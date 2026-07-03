import { Request, Response } from 'express';

export default class DepositAddressController {
    constructor() {

    }

    public startGenerator = (req: Request, res: Response) => {
        let expressApp: any = req.app;
        expressApp.globals.depositAddressGenerator.startDepositAddressBuffer();
        return res.json({ message: 'Address Buffer Generator started successfully!' });
    }

    public stopGenerator = (req: Request, res: Response) => {
        let expressApp: any = req.app;
        expressApp.globals.depositAddressGenerator.stopDepositAddressBuffer();
        return res.json({ message: 'Address Buffer Generator stoped successfully!' });
    }

    public deposits = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let address: string = req.body.address;
            let userId: number = parseInt(req.query.user_id);
            let checkAddress: any = await expressApp.globals.databaseManager.depositAddress
                .find({ address, userId });
            if (checkAddress.length < 1) {
                return res.status(400).send({ error: 'Address or User not found' });
            }


            let symbol: any = req.params.coin;
            let decimals: any;

            if (symbol !== 'ETH') {
                let tokens = await expressApp.globals.databaseManager.erc20Token
                    .find({ symbol });

                if (tokens.length < 1) {
                    return res.status(400).send({ error: 'Coin not found' });
                }
                decimals = tokens[0].decimals;
            } else {
                decimals = 18;
            }

            let depositList = await expressApp.globals.databaseManager.transaction
                .find({
                    coin: symbol,
                    to: address,
                    type: 'receive'
                });

            depositList = depositList.map((deposit: any) => {
                return {
                    value: parseInt(deposit.value) / (10 ** decimals),
                    to: deposit.to,
                    from: deposit.from,
                    txHash: deposit.txHash,
                    time: deposit.time,
                    type: deposit.type,
                    blockNumber: deposit.blockNumber,
                    txFee: (deposit.txFee) ? parseInt(deposit.txFee) / (10 ** 18) : null
                }
            });

            return res.json({
                coin: symbol,
                response: depositList
            });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public tokenManualFlush = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let from: string = req.body.from,
                to: string = req.params.to,
                value: any = req.body.value,
                txHash: string = req.body.transaction_id,
                symbol: string = req.params.coin,
                blockNumber: number = req.body.block,
                userId: number = req.body.user_id;

            let checkAddress: any = await expressApp.globals.databaseManager.depositAddress
                .find({ address: to, userId });
            if (checkAddress.length < 1) {
                return res.status(400).send({ error: 'Address or User not found' });
            }

            let tokens = await expressApp.globals.databaseManager.erc20Token
                .find({ symbol });

            if (tokens.length < 1) {
                return res.status(400).send({ error: 'Coin not found' });
            }
            let decimals = tokens[0].decimals;

            value = expressApp.globals.utilityModule.scientificToDecimal(value * (10 ** decimals));

            await expressApp.globals.tokenFlusher.flushToken(
                from,
                to,
                value,
                txHash,
                blockNumber,
                tokens[0].address,
                symbol,
                decimals,
                0,
                userId
            )
            return res.json({ message: `${symbol} token is being flushed from address ${to}` });

        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public balances = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let address: string = req.body.address;
            let userId: number = parseInt(req.query.user_id);
            let checkAddress: any = await expressApp.globals.databaseManager.depositAddress
                .find({ address, userId });
            if (checkAddress.length < 1) {
                return res.status(400).send({ error: 'Address or User not found' });
            }


            let symbol: any = req.params.coin;
            let decimals;

            if (symbol !== 'ETH') {
                let tokens = await expressApp.globals.databaseManager.erc20Token
                    .find({ symbol: symbol });

                if (tokens.length < 1) {
                    return res.status(400).send({ error: 'Coin not found' });
                }
                decimals = tokens[0].decimals;
            } else {
                decimals = 18;
            }

            // let contract: any = this.tokens[this.tokens.findIndex((x: any) => {
            //     return (x._address).toLowerCase() == tokens[0].contract.toLowerCase();
            // })];


            let depositList = await expressApp.globals.databaseManager.transaction
                .find({
                    coin: symbol,
                    to: address,
                    type: 'receive'
                });

            let sum = 0;

            let depositTotal = depositList.reduce(
                (accumulator: any, currentValue: any) => parseFloat(accumulator) + parseFloat(currentValue.value)
                , sum
            );

            depositTotal = depositTotal / (10 ** decimals);

            return res.json({
                address: address,
                coin: symbol,
                block_chain_balance: depositTotal
            });
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public fetchETHAddress = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let symbol = req.params.coin;
            let userId = req.query.user_id;

            if (!userId || userId < 0) {
                console.log('User id required');
                return res.status(400).send({ error: 'User id required' });
            }

            if (symbol !== 'ETH') {
                let tokens = await expressApp.globals.databaseManager.erc20Token
                    .find({ symbol: symbol });

                if (tokens.length < 1) {
                    console.log('Coin not found');
                    return res.status(400).send({ error: 'Coin not found' });
                }
            }

            let depositAddresses: any = await expressApp.globals.databaseManager.depositAddress.find();
            if (depositAddresses.length > 0) {
                if (depositAddresses.findIndex((addrProp: any) => addrProp.userId == userId) != -1) {
                    return res.json({ address: depositAddresses[depositAddresses.findIndex((addrProp: any) => addrProp.userId == userId)].address });
                } else {
                    depositAddresses = await expressApp.globals.databaseManager.depositAddress
                        .find({
                            inUse: false
                        })
                    await expressApp.globals.databaseManager.depositAddress.update({ address: depositAddresses[0].address }, { inUse: true, userId: userId });
                    return res.json({ address: depositAddresses[0].address });
                }
            } else {
                return res.status(400).send({ error: 'Deposit Address unavailable' });
            }
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }
}