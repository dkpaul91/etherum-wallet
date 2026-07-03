import axios from 'axios';
import TransactionMonitor from '../TransactionMonitor';

const subAbi = require('human-standard-token-abi');

export default class TokenManager {
    constructor(
        private web3: any,
        private databaseManager: any,
        private transactionMonitor: TransactionMonitor
    ) { }

    public addERC20 = async (contractAddress: string, minDeposit: number | undefined) => {
        let minDepo: number;

        let tokens = await this.databaseManager.erc20Token.find({ address: contractAddress });
        // console.log(tokens);
        let blockNum, abi, contract, symbol;

        // console.log(symbol, blockNum);

        if (tokens.length < 1) {
            blockNum = await this.web3.eth.getBlockNumber();
            let url = `https://api.etherscan.io/api?module=contract&action=getabi&address=${contractAddress}`;
            let response: any = await axios.get(url);
            minDepo = (minDeposit) ? minDeposit : 0;
            let tokenObj: any = {
                address: contractAddress,
                blockNumber: blockNum,
                minimumDeposit: minDepo
            };

            if (response) {
                (response.data.status != '0') && (tokenObj.abi = JSON.parse(response.data.result));
                abi = (response.data.status != '0') ? JSON.parse(response.data.result) : subAbi;
            } else {
                abi = subAbi;
            }

            contract = new this.web3.eth.Contract(abi, contractAddress);
            symbol = await contract.methods.symbol().call();
            let decimals = await contract.methods.decimals().call();
            tokenObj.symbol = symbol;
            tokenObj.decimals = decimals;
            await this.databaseManager.erc20Token.create(tokenObj);

        } else {
            minDeposit = tokens[0].minimumDeposit;
            blockNum = tokens[0].blockNumber;
            abi = tokens[0].abi;
            symbol = tokens[0].symbol
        }

        this.transactionMonitor.initiateERC20Deposit();

        // this.tokenEventListener(contractAddress, blockNum, abi);

        return { tokenAddress: contractAddress, token: symbol, minimumDeposit: minDeposit };

    }

    public removeErc20 = async (contractAddress: string) => {
        let tokens = await this.databaseManager.erc20Token.find({ address: contractAddress });

        if (tokens.length < 1) {
            return { error: 'Token not found' };
        }

        let token: any = {};

        token = await this.databaseManager.erc20Token.delete({ address: contractAddress });

        this.transactionMonitor.initiateERC20Deposit();

        return token;
    }

    public listTokens = async () => {
        let tokens = await this.databaseManager.erc20Token.find();
        tokens = tokens.map((token: any) => {
            return {
                address: token.address,
                symbol: token.symbol
            }
        });
        return tokens;
    }
}