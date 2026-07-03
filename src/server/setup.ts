import * as path from 'path';

import { configuration } from '../app.config';

import DatabaseManager from '../modules/DatabaseManager';
import WebTokenAuthenticator from '../modules/WebTokenAuthenticator';
import Transaction from '../modules/Transaction';
import MotherWallet from '../modules/MotherWallet';
import FeeAccount from '../modules/FeeAccount';
import ContractMethods from '../modules/ContractMethods';
import UtilityModule from '../modules/UtilityModule';
import TokenFlusher from '../modules/TokenFlusher';
import TransactionMonitor from '../modules/TransactionMonitor';
import DepositAddressGenerator from '../modules/DepositAddressGenerator';
import TokenManager from '../modules/TokenManager';
import TransactionNotifier from '../modules/TransactionNotifier';
import ForwarderUpdate from '../modules/ForwarderUpdate';
import FeeAccountManager from '../modules/FeeAccountManager';
import TransactionQueue from '../modules/TransactionQueue';
import ErrorHandler from '../modules/ErrorHandler';

const calcTime = (offset: any) => {
    // create Date object for current location
    var d = new Date();

    // convert to msec
    // subtract local time zone offset
    // get UTC time in msec
    var utc = d.getTime() + (d.getTimezoneOffset() * 60000);

    // create new Date object for different city
    // using supplied offset
    var nd = new Date(utc + (3600000 * offset));

    // return time as a string
    return nd.toLocaleString();
}

module.exports = function (app: any) {

    const Web3 = require('web3');
    let web3Rpc = new Web3(new Web3.providers.HttpProvider(configuration.jsonRpcUrl));
    let secondaryRpc = new Web3(new Web3.providers.HttpProvider(configuration.secondaryRpc));
    let tertiaryRpc = new Web3(new Web3.providers.HttpProvider(configuration.tertiaryRpc));
    let primaryProvider = new Web3.providers.WebsocketProvider(configuration.webSocketUrl);
    let secondaryProvider = new Web3.providers.WebsocketProvider(configuration.secondarySocket);
    let tertiaryProvider = new Web3.providers.WebsocketProvider(configuration.tertiarySocket);

    let web3Socket = new Web3(primaryProvider);
    let secondarySocket = new Web3(secondaryProvider);
    let tertiarySocket = new Web3(tertiaryProvider);

    const errorHandler = new ErrorHandler(calcTime);

    primaryProvider.on('connect', () => console.log('Primary provider connected'));
    secondaryProvider.on('connect', () => console.log('Secondary provider connected'));
    tertiaryProvider.on('connect', () => console.log('Tertiary provider connected'));

    primaryProvider.on('end', () => {
        console.log('Primary provider closed');
        errorHandler.customError(new Error('Primary provider closed'));
        console.log('Attempting to reconnect...');
        primaryProvider = new Web3.providers.WebsocketProvider(configuration.webSocketUrl);

        primaryProvider.on('connect', function () {
            console.log('Primary provider Reconnected');
        });

        web3Socket.setProvider(primaryProvider);
    });

    secondaryProvider.on('end', () => {
        console.log('Secondary provider closed');
        errorHandler.customError(new Error('Secondary provider closed'));
        console.log('Attempting to reconnect...');
        secondaryProvider = new Web3.providers.WebsocketProvider(configuration.secondarySocket);

        secondaryProvider.on('connect', function () {
            console.log('Secondary provider Reconnected');
        });

        secondarySocket.setProvider(secondaryProvider);
    });

    tertiaryProvider.on('end', () => {
        console.log('Tertiary provider closed');
        errorHandler.customError(new Error('Tertiary provider closed'));
        console.log('Tertiary => Attempting to reconnect...');
        tertiaryProvider = new Web3.providers.WebsocketProvider(configuration.tertiarySocket);

        tertiaryProvider.on('connect', function () {
            console.log('Tertiary provider Reconnected');
        });

        tertiarySocket.setProvider(tertiaryProvider);
    });

    const assetPath = path.join(__dirname, '../../assets');

    const utilityModule = new UtilityModule();
    const databaseManager = new DatabaseManager();
    const webTokenAuthenticator = new WebTokenAuthenticator();
    const transaction = new Transaction(web3Rpc, utilityModule);
    const motherWallet = new MotherWallet(web3Rpc, assetPath, databaseManager, transaction);
    const feeAccount = new FeeAccount(web3Rpc, databaseManager);
    const transactionNotifier = new TransactionNotifier(webTokenAuthenticator, app);
    const transactionQueue = new TransactionQueue(
        utilityModule,
        web3Rpc,
        transaction,
        databaseManager,
        motherWallet,
        transactionNotifier,
        app
    );
    const contractMethods = new ContractMethods(web3Rpc, motherWallet);
    const forwarderUpdate = new ForwarderUpdate(
        transactionQueue,
        databaseManager,
        contractMethods,
        utilityModule,
        web3Rpc,
        app
    );
    const tokenFlusher = new TokenFlusher(
        contractMethods,
        databaseManager,
        motherWallet,
        feeAccount,
        transactionQueue,
        app
    );
    const transactionMonitor = new TransactionMonitor(
        web3Rpc,
        secondaryRpc,
        tertiaryRpc,
        web3Socket,
        secondarySocket,
        tertiarySocket,
        databaseManager,
        motherWallet,
        assetPath,
        tokenFlusher,
        transactionNotifier,
        app
    );
    const depositAddressGenerator = new DepositAddressGenerator(
        contractMethods,
        transaction,
        feeAccount,
        motherWallet,
        databaseManager,
        transactionQueue,
        app
    );
    const feeAccountManager = new FeeAccountManager(
        feeAccount,
        transaction,
        motherWallet,
        contractMethods,
        databaseManager,
        utilityModule,
        web3Rpc,
        app
    );
    const tokenManager = new TokenManager(web3Rpc, databaseManager, transactionMonitor);

    app.globals = {};

    app.globals.calcTime = calcTime;
    app.globals.errorHandler = errorHandler;
    app.globals.web3 = web3Rpc;
    app.globals.utilityModule = utilityModule;
    app.globals.databaseManager = databaseManager;
    app.globals.webTokenAuthenticator = webTokenAuthenticator;
    app.globals.transaction = transaction;
    app.globals.motherWallet = motherWallet;
    app.globals.feeAccount = feeAccount;
    app.globals.contractMethods = contractMethods;
    app.globals.tokenFlusher = tokenFlusher;
    app.globals.transactionMonitor = transactionMonitor;
    app.globals.depositAddressGenerator = depositAddressGenerator;
    app.globals.forwarderUpdate = forwarderUpdate;
    app.globals.tokenManager = tokenManager;
    app.globals.feeAccountManager = feeAccountManager;
    app.globals.transactionQueue = transactionQueue;
}