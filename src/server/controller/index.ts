import { Router } from 'express';
import WalletController from './WalletController';
import DepositAddressController from './DepositAddressController';
import TokenController from './TokenController';
import WithdrawController from './WithdrawController';

export default class Controller {
    public router: Router;
    private walletController: WalletController;
    private depositAddressController: DepositAddressController;
    private tokenController: TokenController;
    private withdrawController: WithdrawController;

    constructor() {
        this.router = Router();
        this.walletController = new WalletController();
        this.depositAddressController = new DepositAddressController();
        this.tokenController = new TokenController();
        this.withdrawController = new WithdrawController();
        this.routes();
    }

    private routes() {
        this.router
            .post('/create_wallet', this.walletController.createWallet);
        this.router
            .post('/reset_wallet', this.walletController.resetWallet);
        this.router
            .post('/fee_account', this.walletController.createFeeAccount);
        this.router
            .post('/initiate_wallet', this.walletController.initiateWallet);
        this.router
            .post('/mother_wallet/:coin', this.walletController.balance);
        this.router
            .post('/mother_wallet_transactions/:coin', this.walletController.transactions);
        this.router
            .get('/update_coldwallet/', this.walletController.coldWalletUpdateData);
        this.router
            .post('/update_coldwallet/', this.walletController.updateColdWallet);
        this.router
            .get('/update_hardwarewallet/', this.walletController.hardwareWalletUpdateData);
        this.router
            .post('/update_hardwarewallet/', this.walletController.updateHardwareWallet);
        this.router
            .post('/start_address_buffer', this.depositAddressController.startGenerator);
        this.router
            .post('/stop_address_buffer', this.depositAddressController.stopGenerator);
        this.router
            .post('/add_erc20', this.tokenController.addERC20Token);
        this.router
            .post('/remove_erc20', this.tokenController.removeERC20Token);
        this.router
            .post('/list_erc20', this.tokenController.ERC20TokenList);
        this.router
            .post('/manual_token_flush/:coin/:to', this.depositAddressController.tokenManualFlush);
        this.router
            .post('/wallet_creations_service/:coin', this.depositAddressController.fetchETHAddress);
        this.router
            .post('/wallet_details_service/:coin', this.depositAddressController.balances);
        this.router
            .post('/user_deposit_list/:coin', this.depositAddressController.deposits);
        this.router
            .post('/admin_aprove_withdrawal_request/:coin', this.withdrawController.withdrawFund);
    }

}