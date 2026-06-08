import * as os from 'os';
import * as path from 'path';
import { MessageValidator } from './MessageValidator';
import { CommandRouter } from './CommandRouter';
import { FirewallService } from './FirewallService';
import { CleanupHandler } from './CleanupHandler';
import { SocketServer } from './SocketServer';

const socketPath = process.env.AGENT_LOCKER_SOCKET_PATH ?? path.join(os.tmpdir(), 'agent-locker.sock');

const firewall = new FirewallService();
const router = new CommandRouter(firewall);
const validator = new MessageValidator();
const server = new SocketServer(socketPath, validator, router);

new CleanupHandler(firewall).register();

server.start();
console.log(`Agent Locker daemon listening on ${socketPath}`);
