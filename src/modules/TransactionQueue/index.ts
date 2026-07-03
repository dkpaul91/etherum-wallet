// import * as Cron from 'cron';
require('dotenv').config();
import * as Cron from 'node-cron';
import Transaction from '../Transaction';
import MotherWallet from '../MotherWallet';
import UtilityModule from '../UtilityModule';
import TransactionNotifier from '../TransactionNotifier';
const abiDecoder = require('abi-decoder');

const Big = require('big-js');

export default class TransactionQueue {
    private transactionJob: any;
    private transactionBuffer: number;
    private transactionJobStatus: boolean;
    private addressBuffer: number;
    private forwardEthArr: any = [];
    constructor(
        private utilityModule: UtilityModule,
        private web3: any,
        private transaction: Transaction,
        private databaseManager: any,
        private motherWallet: MotherWallet,
        private transactionNotifier: TransactionNotifier,
        private app: any
    ) {
        this.transactionJob = Cron.schedule('*/15 * * * * *', this.sendTransactions, false);
        this.transactionBuffer = 0;
        this.transactionJobStatus = false;
        this.addressBuffer = 0;
    }

    public startTransactionJob = () => {
        (!this.transactionJobStatus) && this.transactionJob.start();
        (!this.transactionJobStatus) && console.log('Transaction Job Started');
        this.transactionJobStatus = true;
    }

    public stopTransactionJob = () => {
        (this.transactionJobStatus) && this.transactionJob.stop();
        this.transactionJobStatus = false;
        this.transactionBuffer = 0;
    }

    public signTransactionData = async (data: data, type: type, extras: any) => {
        if (type.type == 'receive') {
            let count = await this.databaseManager.transactionQueue.find({ "additionData.txHash": extras.txHash });
            if (count.length > 0) {
                return count[0];
            }
        }

        let transactionQueue = await this.databaseManager.transactionQueue.create(
            {
                transactionData: data,
                transactionMeta: type,
                additionData: extras
            }
        );
        return transactionQueue;
    }

    private sendTransactions = async () => {
        let availableTransactions = await this.databaseManager.transactionQueue.find({});
        if (availableTransactions.length > 0 && this.transactionBuffer == 0) {
            for (let i = 0; i < availableTransactions.length; i++) {
                if (!availableTransactions[i].transactionHash) {
                    await this.signAndSendTransaction(availableTransactions[i]);
                } else if (availableTransactions[i].status != 'failed') {
                    await this.transactionVerifier(availableTransactions[i]);
                }
            }
        }
    }

    private transactionVerifier = async (data: any) => {
        try {
            let txn = data.transactionData;
            let txnType = data.transactionMeta;
            let extraData = data.additionData;
            let txHash = data.transactionHash;

            let receipt = await this.web3.eth.getTransactionReceipt(txHash);

            if (receipt && receipt.blockNumber) {

                if (receipt.status == false) {
                    await this.databaseManager.transactionQueue.update(
                        { _id: data._id },
                        { status: 'failed' }
                    );
                    if (txnType.table == 'Transaction') {
                        await this.transactionNotifier.withdrawNotify(
                            extraData.receiver,
                            extraData.totalAmount,
                            extraData.coin,
                            receipt.transactionHash,
                            extraData.withdrawalId,
                            extraData.userId,
                            receipt.status
                        )
                    }
                } else {
                    let latestBlock = await this.web3.eth.getBlock('latest');
                    if ((latestBlock.number - receipt.blockNumber) >= Number(process.env.TRANSACTION_CONFIRMATION_MIN)) {
                        this.transactionUpdate(txn, txnType, extraData, receipt, data._id);
                    }
                }
            }
        } catch (e) {
            this.app.globals.errorHandler.customError(e);
            console.trace('Error in transaction verifier', e.message);
        }
    }

    private signAndSendTransaction = async (data: any) => {
        try {
            let txn = data.transactionData;
            let txnType = data.transactionMeta;
            let extraData = data.additionData;

            if (extraData) {
                if (extraData.txHash) {
                    let count = await this.databaseManager.transaction.find({ txHash: extraData.txHash, type: 'receive' });
                    if (count.length > 0) {
                        await this.databaseManager.transactionQueue.deleteOne({ _id: data._id });
                        return;
                    }
                }
            }

            let signObject = await this.transaction.signTransaction(
                txn.from,
                txn.to,
                txn.gas,
                txn.data,
                txn.gasPrice,
                txn.value,
                false
            );


            (!txn.gasPrice) && (txn.gasPrice = signObject.gasPrice);

            this.transactionBuffer++;

            (txnType.table == 'DepositAddress') && (this.addressBuffer++);


            await this.databaseManager.transactionQueue.update(
                { _id: data._id },
                { $set: { "transactionData.gasPrice": txn.gasPrice } }
            )

            this.transaction.sendTransaction(signObject)
                .on('transactionHash', async (transactionHash: string) => {
                    //console.log(extraData, transactionHash);

                    await this.databaseManager.transactionQueue.update(
                        { _id: data._id },
                        { transactionHash: transactionHash }
                    )
                        // .then(console.log)
                        .catch(console.error);
                    (this.transactionBuffer > 0) && this.transactionBuffer--;
                })
                // .on('receipt', async (receipt: any) => {
                //     this.transactionUpdate(txn, txnType, extraData, receipt, data._id);
                // })
                .on('error', (e: Error) => {
                    this.app.globals.errorHandler.customError(e);
                    (this.transactionBuffer > 0) && this.transactionBuffer--;
                    (txnType.table == 'DepositAddress') && (this.addressBuffer--);
                })
        } catch (e) {
            this.app.globals.errorHandler.customError(e);
            console.trace('Error in transaction block', e.message);
        }

    }

    private transactionUpdate = async (txn: any, txnType: any, extraData: any, receipt: any, _id: any) => {
        try {

            let wallet: any = await this.motherWallet.getWallet();
            let block = await this.web3.eth.getBlock(receipt.blockNumber);

            if (txnType.table == 'DepositAddress') {

                abiDecoder.addABI(JSON.parse(wallet.abi));
                const decodedLogs = abiDecoder.decodeLogs(receipt.logs);
                // console.log(decodedLogs);
                // console.log(decodedLogs[0].events);
                await this.databaseManager.depositAddress.create({
                    address: this.web3.utils.toChecksumAddress(decodedLogs[0].events[0].value),
                    txHash: receipt.transactionHash,
                    txFee: Math.round(this.utilityModule.scientificToDecimal(txn.gasPrice * receipt.gasUsed * 1e9)),
                    motherWallet: wallet._id
                });

                (this.addressBuffer > 0) && this.addressBuffer--;
                (this.addressBuffer == 0) && this.app.globals.transactionMonitor.initiateETHDeposit();

            } else if (txnType.table == 'Transaction') {

                if (txnType.type == 'receive') {
                    if (extraData.userId) {

                        let count = await this.databaseManager.transaction.find({ txHash: extraData.txHash, type: 'receive' });
                        if (count.length < 1) {
                            await this.databaseManager.transaction.create({
                                from: extraData.from,
                                to: extraData.to,
                                value: extraData.value,
                                txHash: extraData.txHash,
                                txFee: Math.round(this.utilityModule.scientificToDecimal(txn.gasPrice * receipt.gasUsed * 1e9)),
                                coin: extraData.coin,
                                blockNumber: block.number,
                                type: 'receive',
                                time: block.timestamp * 1000
                            });
                        }

                        await this.transactionNotifier.depositNotify(
                            extraData.from,
                            extraData.to,
                            extraData.value,
                            extraData.txHash,
                            extraData.coin,
                            extraData.decimals,
                            block.timestamp * 1000,
                            extraData.userId
                        )

                    }
                }

                if (txnType.type == 'send') {
                    if (extraData.coin !== 'ETH') {
                        await this.databaseManager.transaction.create({
                            from: wallet.address,
                            to: extraData.receiver,
                            value: extraData.totalAmount,
                            txHash: receipt.transactionHash,
                            txFee: Math.round(this.utilityModule.scientificToDecimal(txn.gasPrice * receipt.gasUsed * 1e9)),
                            coin: extraData.coin,
                            blockNumber: block.number,
                            type: 'send',
                            time: block.timestamp * 1000
                        })


                        await this.transactionNotifier.withdrawNotify(
                            extraData.receiver,
                            extraData.totalAmount,
                            extraData.coin,
                            receipt.transactionHash,
                            extraData.withdrawalId,
                            extraData.userId,
                            receipt.status
                        )

                    }
                    else {
                        this.forwardEther(
                            wallet.address,
                            extraData.totalFee,
                            receipt.transactionHash,
                            extraData.forwarder,
                            extraData.receiver,
                            this.web3.utils.toWei(extraData.amount.toString(), 'ether'),
                            extraData.subTransactionFee.gas,
                            extraData.subTransactionFee.gasPrice,
                            extraData.withdrawalId,
                            block.number,
                            block.timestamp,
                            extraData.userId
                        )
                    }
                }

            } else if (txnType.table == 'WalletUpdate') {

                (txnType.type == 'coldWalletUpdate') &&
                    await this.databaseManager.wallet.findOneAndUpdate(
                        { _id: wallet._id },
                        { $set: { coldWallet: extraData.address } }
                    );

                (txnType.type == 'hardwareWalletUpdate') &&
                    await this.databaseManager.wallet.findOneAndUpdate(
                        { _id: wallet._id },
                        { $set: { hardwareWallet: [extraData.address, extraData.recovered] } }
                    );

                // console.log(wallet._id, wallet.address);
                (txnType.type == 'forwarderUpdate') &&
                    await this.databaseManager.depositAddress.update(
                        {},
                        { $set: { motherWallet: wallet._id } },
                        { multi: true }
                    );


                await this.databaseManager.walletUpdateTransaction.create({
                    address: extraData.address,
                    motherWallet: wallet._id,
                    txHash: receipt.transactionHash,
                    txFee: Math.round(this.utilityModule.scientificToDecimal(txn.gasPrice * receipt.gasUsed * 1e9)),
                    blockNumber: block.number,
                    type: txnType.type,
                    time: block.timestamp * 1000
                });
            }

            await this.databaseManager.transactionQueue.deleteOne({ _id });

        } catch (e) {
            this.app.globals.errorHandler.customError(e);
            console.trace('Transaction queue processing error', e.message);
        }
    }

    private forwardEther = async (
        walletAddress: string, addedFee: string, preHash: string,
        from: string, to: string, value: string, gas: number, gasPrice: number,
        withdrawalId: any, blockNumber: number, timestamp: number,
        userId: number
    ) => {


        try {
            let transactionObj: any;

            transactionObj = await this.transaction.signTransaction(
                from,
                to,
                gas,
                '0x00',
                gasPrice,
                value,
                true
            );

            this.transaction.sendTransaction(transactionObj)
                .on('transactionHash', (transactionHash: string) => {
                    // checkConfirmationUpdate = transactionHash;
                })
                .on('receipt', async (receipt: any) => {


                })
                .on('confirmation', async (confirmationNumber: number, receipt: any) => {

                    if (confirmationNumber >= Number(process.env.TRANSACTION_CONFIRMATION_MAX) && this.forwardEthArr.indexOf(receipt.transactionHash) > -1) {
                        let ind: any = this.forwardEthArr.indexOf(receipt.transactionHash)
                        this.forwardEthArr.splice(ind, 1);
                    }

                    if (confirmationNumber >= Number(process.env.TRANSACTION_CONFIRMATION_MIN) && confirmationNumber < Number(process.env.TRANSACTION_CONFIRMATION_MAX) && this.forwardEthArr.indexOf(receipt.transactionHash) < 0) {
                        try {
                            this.forwardEthArr.push(receipt.transactionHash);
                            this.transactionNotifier.withdrawNotify(
                                to,
                                Big(value).div(10 ** 18).toFixed(),
                                'ETH',
                                receipt.transactionHash,
                                withdrawalId,
                                userId,
                                receipt.status
                            )

                            await this.databaseManager.transaction.create({
                                from: walletAddress,
                                to: to,
                                forwarder: from,
                                value: value,
                                txHash: preHash,
                                forwardHash: receipt.transactionHash,
                                txFee: addedFee,
                                blockNumber: blockNumber,
                                type: 'send',
                                time: timestamp * 1000
                            });


                        } catch (e) {
                            console.error(e.message)
                        }

                    }
                })
                .on('error', console.log);
        } catch (e) {
            this.app.globals.errorHandler.customError(e);
            console.trace('Forward ether processing error', e.message);
        }
    }
}

interface data {
    from: string,
    to: string | undefined,
    gas: any,
    data: string,
    gasPrice: any,
    value: string
}

interface type {
    table: string,
    type: string | undefined
}