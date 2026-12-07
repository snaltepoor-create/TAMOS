#include <jni.h>
#include <stddef.h>
extern char *sfera_olm_call(const char *input);
extern void sfera_olm_free(char *value);
JNIEXPORT jbyteArray JNICALL Java_app_sfera_messenger_network_NativeOlm_call(JNIEnv *env, jclass cls, jbyteArray input) {
    (void)cls;
    jsize len=(*env)->GetArrayLength(env,input);
    if(len<1 || len>4194304) return NULL;
    jbyteArray padded=(*env)->NewByteArray(env,len+1);
    if(!padded) return NULL;
    jbyte *data=(*env)->GetByteArrayElements(env,padded,NULL);
    if(!data) return NULL;
    (*env)->GetByteArrayRegion(env,input,0,len,data);
    data[len]=0;
    char *result=sfera_olm_call((const char*)data);
    for(jsize i=0;i<=len;i++) ((volatile jbyte*)data)[i]=0;
    (*env)->ReleaseByteArrayElements(env,padded,data,0);
    if(!result) return NULL;
    jsize n=0;while(result[n])n++;
    jbyteArray output=(*env)->NewByteArray(env,n);
    if(output) (*env)->SetByteArrayRegion(env,output,0,n,(jbyte*)result);
    for(jsize i=0;i<n;i++) ((volatile char*)result)[i]=0;
    sfera_olm_free(result);
    return output;
}
