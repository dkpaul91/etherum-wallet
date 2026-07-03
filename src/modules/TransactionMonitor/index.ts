import * as fs from 'fs';
import MotherWallet from '../MotherWallet';
import TokenFlusher from '../TokenFlusher';
import TransactionNotifier from '../TransactionNotifier';

const abiDecoder = require('abi-decoder');

export default class TransactionMonitor {
    private ETHSubscription: any;
    private ERC20Subscription: any;
    private ETHSubscription2: any;
    private ERC20Subscription2: any;
    private ETHSubscription3: any;
    private ERC20Subscription3: any;
    private forwarderABI: any;
    private ethQueue: any = [];
    private currentERC20TxHash: any = [];

    constructor(
        private web3: any,
        private secWeb3: any,
        private terWeb3: any,
        private web3Socket: any,
        private secondarySocket: any,
        private tertiarySocket: any,
        private databaseManager: any,
        private motherWallet: MotherWallet,
        private assetPath: string,
        private tokenFlusher: TokenFlusher,
        private transactionNotifier: TransactionNotifier,
        private app: any
    ) {
        this.forwarderABI = fs.readFileSync(this.assetPath + '/ForwarderABI.json', 'utf8');

    }

    public initiateETHDeposit = () => {
        if (!this.ETHSubscription) {
            this.ETHDepositEvents();
        } else {
            this.ETHSubscription.unsubscribe((error: any, success: any) => {
                (success) && this.ETHDepositEvents();
                (error) && (console.log('Subscription error', error));
            });
        }

        if (!this.ETHSubscription2) {
            this.ETHDepositEvents();
        } else {
            this.ETHSubscription2.unsubscribe((error: any, success: any) => {
                (success) && this.ETHDepositEvents();
                (error) && (console.log('Subscription error', error));
            });
        }

        if (!this.ETHSubscription3) {
            this.ETHDepositEvents();
        } else {
            this.ETHSubscription3.unsubscribe((error: any, success: any) => {
                (success) && this.ETHDepositEvents();
                (error) && (console.log('Subscription error', error));
            });
        }
    }

    public initiateERC20Deposit = () => {
        if (!this.ERC20Subscription) {
            this.ERC20DepositEvents();
        } else {
            this.ERC20Subscription.unsubscribe((error: any, success: any) => {
                (success) && this.ERC20DepositEvents();
                (error) && (console.log('Subscription error', error));
            });
        }
        if (!this.ERC20Subscription2) {
            this.ERC20DepositEvents();
        } else {
            this.ERC20Subscription2.unsubscribe((error: any, success: any) => {
                (success) && this.ERC20DepositEvents();
                (error) && (console.log('Subscription error', error));
            });
        }
        if (!this.ERC20Subscription3) {
            this.ERC20DepositEvents();
        } else {
            this.ERC20Subscription3.unsubscribe((error: any, success: any) => {
                (success) && this.ERC20DepositEvents();
                (error) && (console.log('Subscription error', error));
            });
        }
    }

    private ETHDepositEvents = async () => {

        let self = this;

        let wallet: any = await this.motherWallet.getWallet();

        this.databaseManager.depositAddress.find({})
            .then((addresses: any) => {
                if (addresses.length > 0) {
                    let addressList = addresses.map((token: any) => token.address);
                    console.log('Incoming ETH transaction watch');
                    var subscription = this.web3Socket.eth.subscribe('logs', {
                        address: addressList,
                        topics: ['0x69b31548dea9b3b707b4dff357d326e3e9348b24e7a6080a218a6edeeec48f9b']
                    })
                        .on('data', async (log: any) => {
                            // console.log(log);

                            if (this.ethQueue.indexOf(log.transactionHash) < 0) {
                                this.ethQueue.push(log.transactionHash);
                                this.ETHUpdate(this.web3, log);
                            }

                        })
                        .on('error', console.error);


                    var subscription2 = this.secondarySocket.eth.subscribe('logs', {
                        address: addressList,
                        topics: ['0x69b31548dea9b3b707b4dff357d326e3e9348b24e7a6080a218a6edeeec48f9b']
                    })
                        .on('data', async (log: any) => {
                            // console.log(log);
                            // setTimeout(() => {
                            //     self.ETHUpdate(log);
                            // }, 10000);
                            if (this.ethQueue.indexOf(log.transactionHash) < 0) {
                                this.ethQueue.push(log.transactionHash);
                                this.ETHUpdate(this.secWeb3, log);
                            }
                        })
                        .on('error', console.error);

                    var subscription3 = this.tertiarySocket.eth.subscribe('logs', {
                        address: addressList,
                        topics: ['0x69b31548dea9b3b707b4dff357d326e3e9348b24e7a6080a218a6edeeec48f9b']
                    })
                        .on('data', async (log: any) => {
                            // console.log(log);
                            // setTimeout(() => {
                            //     self.ETHUpdate(log);
                            // }, 10000);
                            if (this.ethQueue.indexOf(log.transactionHash) < 0) {
                                this.ethQueue.push(log.transactionHash);
                                this.ETHUpdate(this.terWeb3, log);
                            }
                        })
                        .on('error', console.error);


                    this.ETHSubscription = subscription;
                    this.ETHSubscription2 = subscription2;
                    this.ETHSubscription3 = subscription3;
                }

            })
            .catch((e: any) => this.app.globals.errorHandler.customError(e));
    }

    private ERC20DepositEvents = async () => {
        let self = this;
        // Read the token addresses to watch transaction events
        this.databaseManager.erc20Token.find()
            .then((tokens: any) => {
                if (tokens.length > 0) {
                    let tokenList = tokens.map((token: any) => token.address);
                    console.log('Incoming ERC20 transaction watch');
                    // console.log(tokenList);
                    var subscription = this.web3Socket.eth.subscribe('logs', {
                        address: tokenList,
                        topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef']
                    })
                        .on('data', (log: any) => {

                            if (this.currentERC20TxHash.indexOf(log.transactionHash) < 0) {
                                this.currentERC20TxHash.push(log.transactionHash);
                                this.ERC20Update(tokens, log);
                            }
                        })
                        .on('error', console.error);

                    var subscription2 = this.secondarySocket.eth.subscribe('logs', {
                        address: tokenList,
                        topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef']
                    })
                        .on('data', async (log: any) => {

                            if (this.currentERC20TxHash.indexOf(log.transactionHash) < 0) {
                                this.currentERC20TxHash.push(log.transactionHash);
                                this.ERC20Update(tokens, log);
                            }
                        })
                        .on('error', console.error);


                    var subscription3 = this.tertiarySocket.eth.subscribe('logs', {
                        address: tokenList,
                        topics: ['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef']
                    })
                        .on('data', async (log: any) => {

                            if (this.currentERC20TxHash.indexOf(log.transactionHash) < 0) {
                                this.currentERC20TxHash.push(log.transactionHash);
                                this.ERC20Update(tokens, log);
                            }
                        })
                        .on('error', console.error);

                    this.ERC20Subscription = subscription;
                    this.ERC20Subscription2 = subscription2;
                    this.ERC20Subscription3 = subscription3;
                }

            })
            .catch((e: any) => this.app.globals.errorHandler.customError(e));
    }

    private ETHUpdate = async (web3: any, log: any) => {
        try {
            let addressAbi = JSON.parse(this.forwarderABI);

            //Decode the logs in the transaction using Contract ABI specfic to that token
            abiDecoder.addABI(addressAbi);
            const decodedLogs = abiDecoder.decodeLogs([log]);
            // console.log(decodedLogs);

            //Filter 'Transfer' events in the log
            let usableLogIndex = decodedLogs.findIndex((x: any) => x.name == 'ForwarderDeposited');

            if (usableLogIndex != -1) {
                let usableLog = decodedLogs[usableLogIndex];
                let _to = web3.utils.toChecksumAddress(usableLog.address),
                    _value = usableLog.events[1].value,
                    _from = web3.utils.toChecksumAddress(usableLog.events[0].value);

                let block = await web3.eth.getBlock(log.blockNumber);
                while (!block) {
                    block = await web3.eth.getBlock(log.blockNumber);
                }

                // setTimeout(
                //     async () => {

                let depoAddrs = await this.databaseManager.depositAddress.find({ address: _to })
                let userId = depoAddrs[0].userId;

                // let block = await web3.eth.getBlock(log.blockNumber);

                if (userId) {

                    let count = await this.databaseManager.transaction.find({
                        txHash: log.transactionHash,
                        type: 'receive'
                    });

                    if (count.length < 1) {
                        this.databaseManager.transaction.create({
                            from: _from,
                            to: _to,
                            value: _value,
                            txHash: log.transactionHash,
                            type: 'receive',
                            blockNumber: block.number,
                            time: block.timestamp * 1000
                        });

                        this.transactionNotifier.depositNotify(
                            _from,
                            _to,
                            _value,
                            log.transactionHash,
                            'ETH',
                            18,
                            block.timestamp * 1000,
                            userId
                        );

                        let ind = this.ethQueue.indexOf(log.transactionHash)
                        this.ethQueue.splice(ind, 1);
                    }

                } else {
                    let ind = this.ethQueue.indexOf(log.transactionHash)
                    this.ethQueue.splice(ind, 1);
                }
                //     }, 10000
                // )

            }
        } catch (e) {
            this.app.globals.errorHandler.customError(e);
        }
    }

    private ERC20Update = async (tokens: any, log: any) => {
        try {

            let tokenIndex = tokens.findIndex((x: any) => x.address.toLowerCase() == log.address.toLowerCase());
            let tokenAbi = tokens[tokenIndex].abi;
            let tokenMinDeposit = tokens[tokenIndex].minimumDeposit;
            let symbol = tokens[tokenIndex].symbol;
            let decimals = tokens[tokenIndex].decimals;

            //Decode the logs in the transaction using Contract ABI specfic to that token
            abiDecoder.addABI(tokenAbi);
            const decodedLogs = abiDecoder.decodeLogs([log]);

            //Filter 'Transfer' events in the log
            let usableLogIndex = decodedLogs.findIndex((x: any) => x.name == 'Transfer');

            if (usableLogIndex != -1) {

                let usableLog = decodedLogs[usableLogIndex];
                let _to = this.web3.utils.toChecksumAddress(usableLog.events[1].value),
                    _value = usableLog.events[2].value,
                    _from = this.web3.utils.toChecksumAddress(usableLog.events[0].value);

                // setTimeout(async () => {

                // }, 10000)
                let addresses = await this.databaseManager.depositAddress.find({ address: _to });

                let count = addresses.length;
                if (count > 0) {
                    let count = await this.databaseManager.transaction.find({
                        txHash: log.transactionHash,
                        type: 'receive'
                    });

                    if (count.length < 1) {
                        // console.log(symbol, log.transactionHash, _to);

                        let userId = addresses[0].userId;
                        await this.tokenFlusher.flushToken(
                            _from,
                            _to,
                            _value,
                            log.transactionHash,
                            log.blockNumber,
                            log.address,
                            symbol,
                            decimals,
                            tokenMinDeposit,
                            userId
                        );
                    }
                    let ind = this.currentERC20TxHash.indexOf(log.transactionHash)
                    this.currentERC20TxHash.splice(ind, 1);
                } else {
                    let ind = this.currentERC20TxHash.indexOf(log.transactionHash)
                    this.currentERC20TxHash.splice(ind, 1);
                }

            }
        } catch (e) {
            this.app.globals.errorHandler.customError(e);
        }
    }

}