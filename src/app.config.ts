require('dotenv').config();

export const configuration = {
    jsonRpcUrl: `http://${process.env.BLOCKCHAIN_HOST}:${process.env.JSONRPC_PORT}`,
    webSocketUrl: `ws://${process.env.BLOCKCHAIN_HOST}:${process.env.WS_PORT}`,
    secondaryRpc: `https://${process.env.INFURA_NETWORK}.infura.io/${process.env.INFURA_KEY}`,
    secondarySocket: `wss://${process.env.INFURA_NETWORK}.infura.io/ws`,
    tertiaryRpc: `http://${process.env.GETH_HOST}:${process.env.JSONRPC_PORT}`,
    tertiarySocket: `ws://${process.env.GETH_HOST}:${process.env.WS_PORT}`,
    secret: 'ZAzlq{+Q&]>]uH{Erjmu98p204uA{W:dLY>k:~T~*JGgA!hQy>J/jmuQ#Y0AD9eNOy?^R',
    maxFreeAddress: 4,
    coldWalletUrl: `https://${process.env.COLD_WALLET_HOST}/api/cold_wallet`,
    proassetzBackend: `https://backend-stage.p1r1o2a3s5s8e13t21z.com`
    // coldWalletUrl: `http://${process.env.COLD_WALLET_HOST}:${process.env.COLD_WALLET_PORT}/api/cold_wallet`,
    // proassetzBackend: `http://${process.env.COLD_WALLET_HOST}:${process.env.COLD_WALLET_PORT}/api/cold_wallet`
}