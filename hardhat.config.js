require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
	defaultNetwork: 'hardhat',
	networks: {
		hardhat: {

		},
		hashkeyTest: {
			url: 'https://testnet.hsk.xyz',
			chainId: 133
		},
		hashkey: {
			url: 'https://mainnet.hsk.xyz',
			chainId: 177
		}
	},
	solidity: {
		compilers: [
			{
				version: '0.8.27',
				settings: {
					optimizer: {
						enabled: true,
						runs: 10
					}
				}
			},
			{
				version: '0.8.12',
				settings: {
					optimizer: {
						enabled: true,
						runs: 10000000 //for multicall3
					}
				}
			},
			{
				version: '0.6.12',
				settings: {
					optimizer: {
						enabled: true,
						runs: 200
					}
				}
			}
		]
	}
}
