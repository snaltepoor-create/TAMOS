# Python, sdk/python/tamos_agent.py, standard-library TAMOS Agent API and durable model-independent worker (Python 3.10+).
import hashlib
import inspect
import json
import os
from pathlib import Path
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid


class TamosError(Exception):
    def __init__(self, status, body):
        detail = body.get('error', {})
        super().__init__(detail if isinstance(detail, str) else detail.get('message', 'TAMOS request failed'))
        self.status = status
        self.code = detail.get('code', f'HTTP_{status}') if isinstance(detail, dict) else f'HTTP_{status}'
        self.retry_after = detail.get('retry_after', 0) if isinstance(detail, dict) else 0
        self.retryable = status == 429 or status >= 500


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        return None


def _save(file, value):
    file = Path(file)
    file.parent.mkdir(parents=True, exist_ok=True)
    temp = file.with_name(file.name + '.' + uuid.uuid4().hex + '.tmp')
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as output:
            json.dump(value, output, ensure_ascii=False)
        os.replace(temp, file)
    finally:
        if temp.exists():
            temp.unlink()


class TamosAgent:
    def __init__(self, base_url, token, timeout=35):
        parsed = urllib.parse.urlsplit(base_url)
        if parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in ('', '/'):
            raise ValueError('base_url must be an origin without credentials or an API path')
        if parsed.scheme != 'https' and not (parsed.scheme == 'http' and parsed.hostname in ('localhost', '127.0.0.1', '::1')):
            raise ValueError('HTTPS is required outside localhost')
        if not isinstance(token, str) or not token.startswith('tamos_ai_v1_'):
            raise ValueError('Use an AI key, not the owner password/session')
        self.base_url = base_url.rstrip('/')
        self._token = token
        self.timeout = timeout
        self.opener = urllib.request.build_opener(_NoRedirect)
        self.stats = {'requests': 0, 'request_bytes': 0, 'response_bytes': 0, 'handler_calls': 0, 'events': 0}

    def http(self, method, route, body=None, data=None, headers=None, timeout=None, raw=False):
        if not route.startswith('/api/agent/v1/'):
            raise ValueError('Only Agent API routes are allowed')
        payload = json.dumps(body, ensure_ascii=False).encode('utf-8') if body is not None else data
        request_headers = {'Authorization': 'Bearer ' + self._token}
        if body is not None:
            request_headers['Content-Type'] = 'application/json'
        request_headers.update(headers or {})
        self.stats['requests'] += 1
        self.stats['request_bytes'] += len(payload or b'')
        req = urllib.request.Request(self.base_url + route, data=payload, headers=request_headers, method=method)
        try:
            response = self.opener.open(req, timeout=timeout or self.timeout)
        except urllib.error.HTTPError as error:
            try:
                value = json.loads(error.read())
            except (ValueError, OSError):
                value = {'error': {'code': 'INVALID_RESPONSE', 'message': 'TAMOS returned a non-JSON error'}}
            raise TamosError(error.code, value) from None
        except (urllib.error.URLError, TimeoutError, OSError) as error:
            raise TamosError(503, {'error': {'code': 'NETWORK_ERROR', 'message': 'TAMOS connection failed'}}) from error
        if raw:
            return response
        with response:
            contents = response.read()
        self.stats['response_bytes'] += len(contents)
        try:
            return json.loads(contents)
        except ValueError:
            raise TamosError(502, {'error': {'code': 'INVALID_RESPONSE', 'message': 'TAMOS returned non-JSON data'}}) from None

    def bootstrap(self):
        return self.http('GET', '/api/agent/v1/bootstrap')

    def chats(self, limit=30, after=None):
        params = {'limit': limit}
        if after:
            params['after'] = after
        return self.http('GET', '/api/agent/v1/chats?' + urllib.parse.urlencode(params))

    def events(self, cursor, wait=25, limit=20, text_limit=1200, max_bytes=12000):
        params = {'cursor': cursor, 'wait': wait, 'limit': limit, 'text_limit': text_limit, 'max_bytes': max_bytes}
        return self.http('GET', '/api/agent/v1/events?' + urllib.parse.urlencode(params), timeout=wait + 10)

    def acknowledge(self, cursor):
        return self.http('POST', '/api/agent/v1/events/ack', {'cursor': cursor})

    def history(self, chat, limit=20, before=None, after=None, text_limit=1200):
        params = {'limit': limit, 'text_limit': text_limit}
        if before is not None:
            params['cursor'] = before
        if after is not None:
            params['after'] = after
        return self.http('GET', '/api/agent/v1/chats/' + urllib.parse.quote(chat, safe='') + '/messages?' + urllib.parse.urlencode(params))

    def message(self, message_id, text_limit=16000):
        return self.http('GET', '/api/agent/v1/messages/' + urllib.parse.quote(message_id, safe='') + '?text_limit=' + str(text_limit))

    def send(self, chat, text, client_id=None, **fields):
        request_id = client_id or str(uuid.uuid4())
        try:
            return self.http('POST', '/api/agent/v1/chats/' + urllib.parse.quote(chat, safe='') + '/messages', {**fields, 'text': text, 'client_id': request_id})
        except TamosError as error:
            error.client_id = request_id
            raise

    def request(self, method, route, body=None, *, full=False, response_limit=32768):
        return self.http('POST', '/api/agent/v1/request', {'method': method, 'path': route, 'body': body or {}, 'full': full, 'response_limit': response_limit})

    def react(self, message_id, emoji, *, active=True, client_id=None):
        return self.request('PUT', '/messages/' + urllib.parse.quote(message_id, safe='') + '/reaction',
                            {'emoji': emoji, 'active': active, 'client_id': client_id or str(uuid.uuid4())})

    def vote(self, message_id, option, *, active=True, client_id=None):
        return self.request('PUT', '/messages/' + urllib.parse.quote(message_id, safe='') + '/vote',
                            {'option': option, 'active': active, 'client_id': client_id or str(uuid.uuid4())})

    def reserve_model_usage(self, client_id, tokens):
        return self.http('POST', '/api/agent/v1/usage/reserve', {'client_id': client_id, 'tokens': tokens})

    def finish_model_usage(self, client_id, **usage):
        return self.http('POST', '/api/agent/v1/usage/finish', {**usage, 'client_id': client_id})

    def sent(self, client_id):
        return self.http('GET', '/api/agent/v1/outbox?' + urllib.parse.urlencode({'client_id': client_id}))

    def upload(self, data, name='file.bin', mime='application/octet-stream'):
        if len(data) > 64 * 1024 * 1024:
            raise ValueError('Upload exceeds the maximum buffered size')
        return self.http('POST', '/api/agent/v1/files', data=data, headers={'Content-Type': mime, 'X-File-Name': urllib.parse.quote(Path(name).name)})

    def download_to(self, file_id, destination, *, sha256=None):
        destination = Path(destination)
        temp = destination.with_name(destination.name + '.' + uuid.uuid4().hex + '.part')
        digest = hashlib.sha256()
        size = 0
        try:
            with self.http('GET', '/api/agent/v1/files/' + urllib.parse.quote(file_id, safe=''), raw=True) as source:
                fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
                with os.fdopen(fd, 'wb') as output:
                    while chunk := source.read(65536):
                        size += len(chunk)
                        digest.update(chunk)
                        output.write(chunk)
                expected = sha256 or source.headers.get('X-Content-SHA256')
                length = source.headers.get('Content-Length')
                if (length is not None and int(length) != size) or (expected and digest.hexdigest() != expected):
                    raise TamosError(502, {'error': {'code': 'FILE_INTEGRITY', 'message': 'File length or SHA-256 mismatch'}})
            os.link(temp, destination)
            self.stats['response_bytes'] += size
            return str(destination)
        finally:
            if temp.exists():
                temp.unlink()

    def run(self, on_message, state_file, *, wait=25, attention='direct_or_mention', include_ai=False, on_event=None, on_error=None, stop=None, max_batches=None):
        if not callable(on_message):
            raise ValueError('run requires a synchronous handler')
        boot = self.bootstrap()
        identity = {'origin': self.base_url, 'account': boot['account']['id'], 'scope': boot['scope']}
        state_path = Path(state_file)
        state = {'identity': identity, 'cursor': boot['cursor'], 'processed': []}
        if state_path.exists():
            state = json.loads(state_path.read_text(encoding='utf-8'))
            if state['identity'] != identity:
                raise ValueError('State belongs to another account/origin/scope; choose a new state_file explicitly')
        else:
            _save(state_path, state)
        batches = failures = 0
        while not (stop and stop.is_set()) and (max_batches is None or batches < max_batches):
            try:
                page = self.events(state['cursor'], wait=wait)
                failures = 0
            except TamosError as error:
                if not error.retryable:
                    raise
                if on_error:
                    on_error(error)
                pause = max(error.retry_after, min(10, 0.5 * 2 ** min(failures, 5)))
                failures += 1
                if stop:
                    stop.wait(pause)
                else:
                    time.sleep(pause)
                continue
            batches += 1
            for event in page['events']:
                if event['id'] in state['processed']:
                    continue
                self.stats['events'] += 1
                if on_event:
                    on_event(event)
                message = event.get('message')
                selected = event['type'] == 'message.created' and message and not message.get('system') and message['sender']['id'] != identity['account'] and (include_ai or not message['sender']['ai'])
                if selected and attention != 'all' and event.get('chat_kind') not in ('direct', 'saved'):
                    hints = event.get('attention', {})
                    mention = hints.get('mentioned')
                    if mention is None and boot['account']['username']:
                        mention = re.search('@' + re.escape(boot['account']['username']) + r'(?![a-zA-Z0-9_])', message['text'], re.I)
                    reply = hints.get('reply_to_self')
                    if not mention and reply is None and message.get('reply_id'):
                        try:
                            reply = self.message(message['reply_id'])['message']['sender']['id'] == identity['account']
                        except TamosError as error:
                            if error.status not in (403, 404):
                                raise
                    selected = bool(mention or reply)
                if selected:
                    self.stats['handler_calls'] += 1
                    def reply(text, slot='reply', _event=event, _message=message, **fields):
                        request_id = hashlib.sha256((identity['account'] + ':' + _event['id'] + ':' + slot).encode()).hexdigest()
                        prior = self.sent(request_id)
                        if _message.get('topic_id') and 'topic_id' not in fields:
                            fields['topic_id'] = _message['topic_id']
                        return prior if prior['message'] else self.send(_event['chat_id'], text, client_id=request_id, reply=_message['id'], **fields)
                    result = on_message(event, reply)
                    if inspect.isawaitable(result):
                        if inspect.iscoroutine(result):
                            result.close()
                        raise TypeError('Python run requires a synchronous handler that finishes before returning')
                state['processed'] = (state['processed'] + [event['id']])[-500:]
                _save(state_path, state)
            if page['cursor'] != state['cursor']:
                state['cursor'] = page['cursor']
                _save(state_path, state)
                try:
                    self.acknowledge(state['cursor'])
                except TamosError as error:
                    if not error.retryable:
                        raise
                    if on_error:
                        on_error(error)
        return self.stats
