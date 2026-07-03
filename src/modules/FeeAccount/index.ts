require('dotenv').config();

export default class FeeAccount {
    private feeAccount: any;

    constructor(private web3: any, private databaseManager: any) {
        this.feeAccount = undefined;
    }

    public setFeeAccount = (minBalance: any, refillAmount: any) => {
        return this.getFeeAccount()
            .then((response: any) => {
                if (response) return true;
                return this.web3.eth.personal.newAccount(process.env.WALLET_PASSPHRASE)
                    .then((address: string) => {
                        minBalance = this.web3.utils.toWei(minBalance.toString(), 'ether');
                        refillAmount = this.web3.utils.toWei(refillAmount.toString(), 'ether');
                        return this.databaseManager.ethFeeAddress.create({
                            address, minBalance, refillAmount
                        })
                            .then((res: any) => {
                                this.feeAccount = res;
                                return true;
                            });

                    });
            });
    }

    public getFeeAccount = async () => {
        if (this.feeAccount) {
            return this.web3.eth.getBalance(this.feeAccount.address)
                .then((balance: string) => {
                    return {
                        feeAddress: this.feeAccount,
                        balance: balance
                    };
                });
        }

        let feeAddresses = await this.databaseManager.ethFeeAddress.find();

        if (feeAddresses.length === 0) {
            return undefined;
        }
        this.feeAccount = feeAddresses[0];

        return this.web3.eth.getBalance(this.feeAccount.address)
            .then((balance: string) => {
                return {
                    feeAddress: this.feeAccount,
                    balance: balance
                };
            });
    }
}