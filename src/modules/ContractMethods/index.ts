import MotherWallet from '../MotherWallet';

export default class ContractMethods {
    private contract: any;
    private wallet: any;

    constructor(private web3: any, private motherWallet: MotherWallet) { }

    private checkContract = async (from: string) => {
        if (!await this.motherWallet.getWallet()) {
            return false;
        } else if (!this.contract) {
            this.wallet = await this.motherWallet.getWallet();
            this.contract = new this.web3.eth.Contract(JSON.parse(this.wallet.abi), this.wallet.address, { from });
            return true;
        }
        return true;
    }

    public resetContract = () => this.contract = undefined;

    public sendEther = async (
        from: string,
        toAddress: string,
        value: string | number,
        data: string,
        expireTime: number,
        signature: string
    ) => {
        if (!await this.checkContract(from)) {
            return undefined;
        }
        return {
            data: this.contract.methods.sendMultiSig(
                toAddress,
                value,
                data,
                expireTime,
                signature
            ).encodeABI()
        }
    }

    public sendToken = async (
        from: string,
        toAddress: string,
        value: string | number,
        expireTime: number,
        signature: string,
        contractAddress: string
    ) => {
        if (!await this.checkContract(from)) {
            return undefined;
        }
        return {
            data: this.contract.methods.multiSigToken(
                toAddress,
                value,
                signature,
                expireTime,
                contractAddress
            ).encodeABI()
        }
    }

    public forwarderGenerate = async (from: string) => {
        if (!await this.checkContract(from)) {
            return undefined;
        }
        return {
            data: this.contract.methods.createForwarder().encodeABI()
        }
    }

    public flushToken = async (from: string, address: string, contract: string) => {
        if (!await this.checkContract(from)) {
            return undefined;
        }
        return {
            data: this.contract.methods.flushForwarderTokens(address, contract).encodeABI()
        }
    }

    public updateColdWallet = async (from: string, coldWallet: string, signature: string) => {
        if (!await this.checkContract(from)) {
            return undefined;
        }
        return {
            data: this.contract.methods.updateColdWallet(coldWallet, signature).encodeABI()
        }
    }

    public updateHardwareWallet = async (from: string, hardwareWallet: string, signature: string) => {
        if (!await this.checkContract(from)) {
            return undefined;
        }
        return {
            data: this.contract.methods.updateHardwareWallet(hardwareWallet, signature).encodeABI()
        }
    }

    public updateDepositAddresses = async (from: string, forwarders: Array<string>, newOwner: string) => {
        if (!await this.checkContract(from)) {
            return undefined;
        }
        return {
            data: this.contract.methods.updateForwarderOwner(forwarders, newOwner).encodeABI()
        }
    }
}