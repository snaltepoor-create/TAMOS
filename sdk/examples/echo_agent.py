# Python, sdk/examples/echo_agent.py, runnable transport demo with no model dependency or external inference calls.
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'python'))
from tamos_agent import TamosAgent

config_file = Path(os.environ['TAMOS_AGENT_CONFIG'])
config = json.loads(config_file.read_text(encoding='utf-8'))
client = TamosAgent(config['baseUrl'], config['token'])
state = os.environ.get('TAMOS_AGENT_STATE', str(config_file.parent / (config['agentId'] + '.agent-state.json')))

def handle(event, reply):
    reply('Принято: ' + event['message']['text'][:500])
    print('Replied to event ' + event['id'])

print('TAMOS transport demo: waiting for a direct message or @mention. No model is connected.')
try:
    client.run(handle, state)
except KeyboardInterrupt:
    pass
