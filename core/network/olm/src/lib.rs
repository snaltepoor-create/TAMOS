//! Narrow binding to upstream Olm. No cryptographic primitives/protocol here.
//! Pickles only cross the main-process boundary in memory; JS seals them with
//! OS protection before writing a single transactional SQLite record.
use serde_json::{Value, json};
use vodozemac::{Curve25519PublicKey, Ed25519PublicKey, Ed25519Signature};
use vodozemac::olm::{Account, Session, SessionConfig, OlmMessage};
#[cfg(target_arch = "wasm32")]
use wasm_bindgen::prelude::*;

fn account(value: &Value) -> Result<Account, String> {
    Ok(Account::from_pickle(serde_json::from_value(value.clone()).map_err(|_| "account")?))
}
fn session(value: &Value) -> Result<Session, String> {
    Ok(Session::from_pickle(serde_json::from_value(value.clone()).map_err(|_| "session")?))
}
fn text<'a>(v: &'a Value, k: &str) -> Result<&'a str, String> {
    v[k].as_str().ok_or_else(|| "field".into())
}
pub fn run(v: Value) -> Result<Value, String> {
    match text(&v,"op")? {
        "new" => { let a=Account::new(); Ok(json!({"account":a.pickle(),"curve":a.curve25519_key().to_base64(),"ed":a.ed25519_key().to_base64()})) }
        "invite" => {
            let mut a=account(&v["account"])?;
            if a.stored_one_time_key_count()>=256 { return Err("invite_limit".into()); }
            let generated=a.generate_one_time_keys(1);
            if !generated.removed.is_empty() { return Err("key_eviction".into()); }
            let key=generated.created.first().ok_or("key")?.to_base64();
            a.mark_keys_as_published();
            Ok(json!({"account":a.pickle(),"key":key}))
        }
        "remove_keys" => {
            let mut a=account(&v["account"])?;
            for key in v["keys"].as_array().ok_or("keys")? {
                let k=Curve25519PublicKey::from_base64(key.as_str().ok_or("key")?).map_err(|_|"key")?;
                // Standard upstream removal, only for expired invitation leases.
                // The returned secret is dropped here, never exposed to JS.
                drop(a.remove_one_time_key(k));
            }
            Ok(json!({"account":a.pickle(),"count":a.stored_one_time_key_count()}))
        }
        "message_info" => {
            let m:OlmMessage=serde_json::from_value(v["message"].clone()).map_err(|_|"message")?;
            Ok(match m {OlmMessage::PreKey(pre)=>json!({"key":pre.one_time_key().to_base64(),"curve":pre.identity_key().to_base64(),"id":pre.session_id()}),_=>json!({})})
        }
        "sign" => Ok(json!({"signature":account(&v["account"])?.sign(text(&v,"text")?).to_base64()})),
        "verify" => {
            let k=Ed25519PublicKey::from_base64(text(&v,"ed")?).map_err(|_|"key")?;
            let s=Ed25519Signature::from_base64(text(&v,"signature")?).map_err(|_|"signature")?;
            k.verify(text(&v,"text")?.as_bytes(), &s).map_err(|_|"signature")?;
            Ok(json!({"valid":true}))
        }
        "outbound" => {
            let k=Curve25519PublicKey::from_base64(text(&v,"curve")?).map_err(|_|"key")?;
            let o=Curve25519PublicKey::from_base64(text(&v,"key")?).map_err(|_|"key")?;
            let s=account(&v["account"])?.create_outbound_session(SessionConfig::version_1(),k,o).map_err(|_|"outbound")?;
            Ok(json!({"session":s.pickle(),"id":s.session_id()}))
        }
        "encrypt" => {
            let mut s=session(&v["session"])?;
            let m=s.encrypt(text(&v,"text")?).map_err(|_|"encrypt")?;
            Ok(json!({"session":s.pickle(),"id":s.session_id(),"message":m}))
        }
        "decrypt" => {
            let m:OlmMessage=serde_json::from_value(v["message"].clone()).map_err(|_|"message")?;
            let (mut s,bytes,a)=if v["session"].is_null() {
                let mut a=account(&v["account"])?;
                let k=Curve25519PublicKey::from_base64(text(&v,"curve")?).map_err(|_|"key")?;
                let OlmMessage::PreKey(pre)=&m else { return Err("missing_session".into()); };
                let r=a.create_inbound_session(SessionConfig::version_1(),k,pre).map_err(|_|"inbound")?;
                (r.session,Some(r.plaintext),Some(a.pickle()))
            } else { (session(&v["session"])?,None,None) };
            let plain=match bytes {Some(b)=>b,None=>s.decrypt(&m).map_err(|_|"decrypt")?};
            Ok(json!({"session":s.pickle(),"account":a,"id":s.session_id(),"text":String::from_utf8(plain).map_err(|_|"utf8")?}))
        }
        _ => Err("operation".into())
    }
}
#[cfg(target_arch = "wasm32")]
#[wasm_bindgen]
pub fn invoke(input: &str) -> Result<String, JsValue> {
    let v=serde_json::from_str(input).map_err(|_|JsValue::from_str("Invalid Olm request"))?;
    run(v).and_then(|r|serde_json::to_string(&r).map_err(|_|"serialize".into()))
        .map_err(|_|JsValue::from_str("Olm operation rejected"))
}

// Native-only C ABI. Java calls this through a private JNI byte[] adapter;
// neither this operation API nor its account/session values are WebView APIs.
#[cfg(not(target_arch = "wasm32"))]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn sfera_olm_call(input: *const std::ffi::c_char) -> *mut std::ffi::c_char {
    use std::ffi::{CStr, CString};
    let result = std::panic::catch_unwind(|| {
        if input.is_null() { return Err("input".to_string()); }
        let s = unsafe { CStr::from_ptr(input) }.to_str().map_err(|_| "utf8")?;
        if s.len() > 4 * 1024 * 1024 { return Err("size".into()); }
        let value = serde_json::from_str(s).map_err(|_| "json")?;
        run(value)
    });
    let value = match result { Ok(Ok(v)) => v, _ => json!({"error":"E2EE_REJECTED"}) };
    CString::new(value.to_string()).expect("JSON has no literal NUL").into_raw()
}
#[cfg(not(target_arch = "wasm32"))]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn sfera_olm_free(value: *mut std::ffi::c_char) {
    if !value.is_null() { drop(unsafe { std::ffi::CString::from_raw(value) }); }
}
