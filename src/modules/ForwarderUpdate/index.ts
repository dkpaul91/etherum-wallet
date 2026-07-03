import ContractMethods from "../ContractMethods";
import UtilityModule from "../UtilityModule";
import TransactionQueue from "../TransactionQueue";

export default class ForwarderUpdate {
    constructor(
        private transactionQueue: TransactionQueue,
        private databaseManager: any,
        private contractMethods: ContractMethods,
        private utilityModule: UtilityModule,
        private web3: any,
        private app: any
    ) {

    }

    public updateDepositAddress = async (
        wallet: any,
        forwarders: any,
        feeAccount: any,
        newWallet: any
    ) => {
        try {

            forwarders = forwarders.map((address: any) => address.address);

            let { data }: any = await this.contractMethods.updateDepositAddresses(
                feeAccount.feeAddress.address,
                forwarders,
                newWallet.address
            );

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
                    table: 'WalletUpdate',
                    type: 'forwarderUpdate'
                },
                {
                    address: newWallet.address
                }
            );

        } catch (e) {
            this.app.globals.errorHandler.customError(e);
        }
    }
}