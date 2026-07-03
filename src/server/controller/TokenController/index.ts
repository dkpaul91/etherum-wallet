import { Request, Response } from 'express';

export default class TokenController {
    constructor() { }

    public addERC20Token = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let contractAddress: string = expressApp.globals.web3.utils.toChecksumAddress(req.body.contract);
            let minDeposit: number | undefined = req.body.minDeposit;

            let response = await expressApp.globals.tokenManager.addERC20(contractAddress, minDeposit);

            return res.json(response);
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public removeERC20Token = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;
            let contractAddress: string = expressApp.globals.web3.utils.toChecksumAddress(req.body.contract);

            let response = await expressApp.globals.tokenManager.removeErc20(contractAddress);

            return res.json(response);
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }

    public ERC20TokenList = async (req: Request, res: Response) => {
        try {
            let expressApp: any = req.app;

            let response = await expressApp.globals.tokenManager.listTokens();

            return res.json(response);
        } catch (e) {
            let expressApp: any = req.app;
            expressApp.globals.errorHandler.customError(e);
            return res.status(500).send({ ETH_exception: e.message });
        }
    }
}