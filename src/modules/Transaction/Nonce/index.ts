class TransactionPool {
    private nonce: any;

    constructor() {
    }

    public setNonce = (nonce: number) => {
        this.nonce = nonce;
    }

    public getNonce = () => {
        return this.nonce;
    }
}
var publicNonce = new TransactionPool();
export default publicNonce;
