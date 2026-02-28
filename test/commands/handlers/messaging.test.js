'use strict';

/* globals describe, it */
/* eslint-disable no-unused-expressions */
const chai = require('chai');
const expect = chai.expect;
const sinon = require('sinon');
const sinonChai = require('sinon-chai');
const mocks = require('../../mocks');
const messaging = require('../../../src/commands/handlers/messaging');
const IrcCommand = require('../../../src/commands/command');

chai.use(sinonChai);

function createMock() {
    const mock = mocks.IrcCommandHandler([messaging]);
    // PRIVMSG handler calls handler.network.extractTargetGroup()
    mock.spies.network.extractTargetGroup = sinon.stub().returns(null);
    return mock;
}

describe('src/commands/handlers/messaging.js', function() {
    describe('PRIVMSG handler — CTCP VERSION', function() {
        it('should emit ctcp request with type VERSION', function() {
            const mock = createMock();
            mock.spies.connection.options = { version: 'test-client 1.0' };
            const cmd = new IrcCommand('PRIVMSG', {
                nick: 'attacker',
                ident: 'user',
                hostname: 'host.example.com',
                params: ['mybot', '\x01VERSION\x01'],
                tags: {}
            });
            mock.handlers.PRIVMSG(cmd, mock.spies);

            expect(mock.spies.emit).to.have.been.calledOnce;
            expect(mock.spies.emit).to.have.been.calledWith('ctcp request', sinon.match({
                nick: 'attacker',
                ident: 'user',
                hostname: 'host.example.com',
                target: 'mybot',
                type: 'VERSION',
                message: 'VERSION'
            }));
        });

        it('should NOT write directly to connection', function() {
            const mock = createMock();
            mock.spies.connection.options = { version: 'test-client 1.0' };
            const cmd = new IrcCommand('PRIVMSG', {
                nick: 'attacker',
                ident: 'user',
                hostname: 'host.example.com',
                params: ['mybot', '\x01VERSION\x01'],
                tags: {}
            });
            mock.handlers.PRIVMSG(cmd, mock.spies);

            expect(mock.spies.connection.write).to.not.have.been.called;
            // Guard: ensure the handler still emitted rather than silently dropped the message
            expect(mock.spies.emit).to.have.been.calledOnce;
        });
    });

    describe('PRIVMSG handler — CTCP ACTION', function() {
        it('should emit action event', function() {
            const mock = createMock();
            const cmd = new IrcCommand('PRIVMSG', {
                nick: 'someone',
                ident: 'user',
                hostname: 'host.example.com',
                params: ['#channel', '\x01ACTION waves\x01'],
                tags: {}
            });
            mock.handlers.PRIVMSG(cmd, mock.spies);

            expect(mock.spies.emit).to.have.been.calledOnce;
            expect(mock.spies.emit).to.have.been.calledWith('action', sinon.match({
                nick: 'someone',
                target: '#channel',
                message: 'waves'
            }));
        });
    });

    describe('PRIVMSG handler — other CTCP (PING)', function() {
        it('should emit ctcp request with type PING', function() {
            const mock = createMock();
            const cmd = new IrcCommand('PRIVMSG', {
                nick: 'someone',
                ident: 'user',
                hostname: 'host.example.com',
                params: ['mybot', '\x01PING 12345\x01'],
                tags: {}
            });
            mock.handlers.PRIVMSG(cmd, mock.spies);

            expect(mock.spies.emit).to.have.been.calledOnce;
            expect(mock.spies.emit).to.have.been.calledWith('ctcp request', sinon.match({
                nick: 'someone',
                type: 'PING',
                message: 'PING 12345'
            }));
        });
    });

    describe('PRIVMSG handler — normal message', function() {
        it('should emit privmsg event', function() {
            const mock = createMock();
            const cmd = new IrcCommand('PRIVMSG', {
                nick: 'someone',
                ident: 'user',
                hostname: 'host.example.com',
                params: ['#channel', 'hello world'],
                tags: {}
            });
            mock.handlers.PRIVMSG(cmd, mock.spies);

            expect(mock.spies.emit).to.have.been.calledOnce;
            expect(mock.spies.emit).to.have.been.calledWith('privmsg', sinon.match({
                nick: 'someone',
                target: '#channel',
                message: 'hello world'
            }));
        });
    });
});
