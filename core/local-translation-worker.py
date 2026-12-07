# Python, core/local-translation-worker.py, offline text translation; stdin/stdout only, no text files or network downloads.
import os, sys, json, pathlib, re
sys.stdin.reconfigure(encoding='utf-8')
sys.stdout.reconfigure(encoding='utf-8')
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', TOKENIZERS_PARALLELISM='false')
import ctranslate2
from transformers import M2M100Tokenizer

root = pathlib.Path(sys.argv[1]).resolve()
tokenizer = M2M100Tokenizer.from_pretrained(str(root / 'm2m100-source'), local_files_only=True)
translator = ctranslate2.Translator(str(root / 'm2m100-int8'), device='cpu', compute_type='int8', inter_threads=1, intra_threads=2)
print(json.dumps({'ready': True}), flush=True)
for line in sys.stdin:
    request = None
    try:
        request = json.loads(line)
        source, target, text = request['source'], request['target'], request['text']
        if not isinstance(text, str) or not text or len(text) > 16000:
            raise ValueError('Invalid input')
        if source not in tokenizer.lang_code_to_id or target not in tokenizer.lang_code_to_id:
            raise ValueError('Unsupported language')
        if source == target:
            result = text
        else:
            tokenizer.src_lang = source
            parts = []
            # Bound each model input while preserving paragraph breaks in the original publication.
            for paragraph in text.split('\n'):
                if not paragraph.strip():
                    parts.append('')
                    continue
                chunks = [paragraph]
                safe_chunks = []
                while chunks:
                    chunk = chunks.pop(0)
                    tokens = tokenizer.convert_ids_to_tokens(tokenizer.encode(chunk))
                    if len(tokens) > 480:
                        middle = len(chunk) // 2
                        at = chunk.rfind(' ', 0, middle)
                        at = at if at > middle // 2 else middle
                        chunks[0:0] = [chunk[:at], chunk[at:]]
                        continue
                    safe_chunks.append(tokens)
                translated = []
                prefix = tokenizer.lang_code_to_token[target]
                for tokens in safe_chunks:
                    output = translator.translate_batch([tokens], target_prefix=[[prefix]], beam_size=2, max_decoding_length=512, repetition_penalty=1.1)[0].hypotheses[0]
                    if output and output[0] == prefix:
                        output = output[1:]
                    value = tokenizer.decode(tokenizer.convert_tokens_to_ids(output), skip_special_tokens=True)
                    if not value.strip() or re.search(r'([^\W\d_])\1{11,}', value):
                        raise ValueError('Degenerate translation')
                    translated.append(value)
                parts.append(' '.join(translated))
            result = '\n'.join(parts)
        print(json.dumps({'id': request['id'], 'text': result}, ensure_ascii=False), flush=True)
    except Exception:
        print(json.dumps({'id': request.get('id') if isinstance(request, dict) else None, 'error': 'Local translation failed'}), flush=True)
