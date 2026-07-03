import ContractMethods from '../ContractMethods';
import MotherWallet from '../MotherWallet';
import FeeAccount from '../FeeAccount';
import TransactionQueue from '../TransactionQueue';

export default class TokenFlusher {
    constructor(
        private contractMethods: ContractMethods,
        private databaseManager: any,
        private motherWallet: MotherWallet,
        private feeAccount: FeeAccount,
        private transactionQueue: TransactionQueue,
        private app: any
    ) { }

    public flushToken = async (
        from: string,
        to: string,
        value: string,
        txHash: string,
        blockNumber: number,
        contract: string,
        symbol: string,
        decimals: number,
        minimumDeposit: number,
        userId: number | null
    ) => {

        this.databaseManager.transaction.find({ txHash: txHash, type: 'receive' })
            .then(async (transactions: any) => {
                let count = transactions.length;
                if (count < 1) {

                    if (parseInt(value) / (10 ** decimals) > minimumDeposit) {

                        let feeAccount = await this.feeAccount.getFeeAccount();
                        let wallet: any = await this.motherWallet.getWallet();

                        let { data }: any = await this.contractMethods.flushToken(feeAccount.feeAddress.address, to, contract);

                        // let transactionFee = await this.transaction.transactionFee(feeAccount.feeAddress.address, wallet.address, data, '0');

                        let transactionObj = {
                            from: feeAccount.feeAddress.address,
                            to: wallet.address,
                            gas: 500000,
                            data: data,
                            gasPrice: undefined,
                            value: '0'
                        }

                        await this.transactionQueue.signTransactionData(
                            transactionObj,
                            {
                                table: 'Transaction',
                                type: 'receive'
                            },
                            {
                                userId,
                                coin: symbol,
                                txHash,
                                from,
                                to,
                                value,
                                decimals
                            }
                        );

                    }
                }
            })
            .catch((e: any) => this.app.globals.errorHandler.customError(e));
    }
}