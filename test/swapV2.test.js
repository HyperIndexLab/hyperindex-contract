const ethers = require('ethers')
const { parseUnits, formatUnits } = require('ethers')

describe('HyperindexV2.test', function () {
	
	let accounts
	let provider
	let factory
	let weth
	let usdt
	let router
	let pool

	before(async function () {
		accounts = await hre.ethers.getSigners()
		provider = accounts[0].provider
		console.log('account0', accounts[0].address)
		console.log('account1', accounts[1].address)
		console.log('account2', accounts[2].address)
	})
	
	it('deploy', async function () {
        const HyperindexV2Factory = await hre.ethers.getContractFactory('HyperindexV2Factory')
		factory = await HyperindexV2Factory.deploy(accounts[0].address)
		await factory.waitForDeployment()
		console.log('factory deployed to:', factory.target)
		console.log('INIT_CODE_PAIR_HASH', await factory.INIT_CODE_PAIR_HASH())

		await factory.setFeeTo(accounts[0].address)
		console.log('factory setFeeTo done')

		const WETH = await hre.ethers.getContractFactory('WETH')
		weth = await WETH.deploy()
		await weth.waitForDeployment()
		console.log('WETH deployed to:', weth.target)

		const USDT = await hre.ethers.getContractFactory('MockERC20')
		usdt = await USDT.deploy('TEST USDT', 'USDT')
		await usdt.waitForDeployment()
		console.log('USDT deployed to:', usdt.target)
		
		await usdt.setDecimals(6)
		console.log('USDT setDecimals done')
		
		await usdt.mint(accounts[1].address, parseUnits('1000', 6))
		await usdt.mint(accounts[2].address, parseUnits('1000', 6))
		console.log('USDT mint done')

		const Router = await hre.ethers.getContractFactory('HyperindexV2Router02')
		router = await Router.deploy(factory.target, weth.target)
		await router.waitForDeployment()
		console.log('router deployed to:', router.target)

		await print()
	})

	it('createPair', async function () {
		let pairForAddr = await router.pairFor(weth.target, usdt.target)
		console.log('pairForAddr:', pairForAddr)
		
		await factory.createPair(weth.target, usdt.target)
		let pairAddr = await factory.getPair(weth.target, usdt.target)
		console.log('pairAddr:', pairAddr)

		pairAddr = await factory.getPair(usdt.target, weth.target)
		console.log('pairAddr:', pairAddr)

		const HyperindexV2Pair = await hre.ethers.getContractFactory('HyperindexV2Pair')
		pool = HyperindexV2Pair.attach(pairAddr)
	})

	it('addLiquidity', async function () {
		let user = accounts[1]
		await usdt.connect(user).approve(router.target, parseUnits('1000', 6))
		console.log('approved')

		await router.connect(user).addLiquidityETH(
			usdt.target, parseUnits('1000', 6), 0n, 0n, user.address, await getDeadline(), 
			{ value: parseUnits('1', 18)}
		)

		console.log('done')
		await print()
	})

	it('swapExactTokensForETH', async function () {
		let user = accounts[2]
		await usdt.connect(user).approve(router.target, parseUnits('1000', 6))
		console.log('approved')

		await router.connect(user).swapExactTokensForETH(
			parseUnits('100', 6), 0n, [usdt.target, weth.target], user.address, await getDeadline()
		)

		console.log('done')
		await print()
	})

	it('removeLiquidityETH', async function () {
		let user = accounts[1]
		let liquidity = await pool.balanceOf(user.address)
		console.log('liquidity:', liquidity)
		await pool.connect(user).approve(router.target, liquidity)
		console.log('approved')

		await router.connect(user).removeLiquidityETH(
			usdt.target, liquidity, 0n, 0n, user.address, await getDeadline()
		)

		console.log('done')
		await print()
	})

	it('claim fee', async function () {
		let user = accounts[0]
		let liquidity = await pool.balanceOf(user.address)
		console.log('liquidity:', liquidity)
		await pool.connect(user).approve(router.target, liquidity)
		console.log('approved')

		await router.connect(user).removeLiquidityETH(
			usdt.target, liquidity, 0n, 0n, user.address, await getDeadline()
		)

		console.log('done')
		await print()
	})

	
	async function getDeadline() {
		let blockNumber = await provider.getBlockNumber()
		let block = await provider.getBlock(blockNumber)
		return block.timestamp + 3600 * 24
	}

    async function print() {
        console.log('')
		for (let i=0; i<3; i++) {
			console.log('account' + i + ':', 
				formatUnits(await usdt.balanceOf(accounts[i].address), 6) + ' USDT\t', 
				formatUnits(await provider.getBalance(accounts[i].address), 18) + ' ETH'
			)
		}
        console.log('')
	}
})