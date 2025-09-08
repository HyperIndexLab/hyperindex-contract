const ethers = require('ethers')
const { parseUnits, formatUnits, AbiCoder } = require('ethers')
const { expect } = require('chai')
const { computePoolAddress, FeeAmount, Pool, Position, Route, SwapQuoter,
    SwapRouter, Trade, NonfungiblePositionManager, nearestUsableTick, TickMath
} = require('@uniswap/v3-sdk')
const { Token, Ether, Currency, CurrencyAmount, Percent,
    TradeType, sqrt } = require('@uniswap/sdk-core')
const JSBI = require('jsbi')
const IUniswapV3PoolABI = require('@uniswap/v3-core/artifacts/contracts/interfaces/IUniswapV3Pool.sol/IUniswapV3Pool.json')

const ChainId = 1

describe('swapV3.test', function () {

    let accounts
    let provider
    let factory
    let weth
    let meme
    let usdt
    let router
    let quoter
    let pool
    let USDT_TOKEN
    let MEME_TOKEN
    let initCodeHash

    before(async function () {
        accounts = await hre.ethers.getSigners()
        provider = accounts[0].provider
        console.log('account0', accounts[0].address)
        console.log('account1', accounts[1].address)
        console.log('account2', accounts[2].address)
    })

    it('deploy', async function () {
        const SwapV3Factory = await hre.ethers.getContractFactory('HyperindexV3Factory')
        factory = await SwapV3Factory.deploy()
        await factory.waitForDeployment()
        console.log('factory deployed to:', factory.target)

        const WETH = await hre.ethers.getContractFactory('WETH')
        weth = await WETH.deploy()
        await weth.waitForDeployment()
        console.log('WETH deployed to:', weth.target)

        const MockERC20 = await hre.ethers.getContractFactory('MockERC20')
        usdt = await MockERC20.deploy('TEST USDT', 'USDT')
        await usdt.waitForDeployment()
        console.log('USDT deployed to:', usdt.target)

        await usdt.setDecimals(6)
        console.log('USDT setDecimals done')

        await usdt.mint(accounts[1].address, parseUnits('10000', 6))
        await usdt.mint(accounts[2].address, parseUnits('10000', 6))
        console.log('USDT mint done')

        USDT_TOKEN = new Token(ChainId, usdt.target, 6, 'USDT', 'TEST USDT')
        
        while (true) {
            meme = await MockERC20.deploy('TEST MEME', 'MEME')
            await meme.waitForDeployment()
            MEME_TOKEN = new Token(ChainId, meme.target, 18, 'MEME', 'TEST MEME')
            if (!USDT_TOKEN.sortsBefore(MEME_TOKEN)) break
        }
        console.log('MEME deployed to:', meme.target)

        await meme.mint(accounts[1].address, parseUnits('10000', 18))
        await meme.mint(accounts[2].address, parseUnits('10000', 18))
        console.log('MEME mint done')

        const TokenDescriptor = await hre.ethers.getContractFactory('TokenDescriptor')
        const tokenDescriptor = await TokenDescriptor.deploy()
        await tokenDescriptor.waitForDeployment()

        const NonfungiblePositionManager = await hre.ethers.getContractFactory('NonfungiblePositionManager')
        positionManager = await NonfungiblePositionManager.deploy(factory.target, weth.target, tokenDescriptor.target)
        await positionManager.waitForDeployment()
        console.log('NonfungiblePositionManager deployed to:', positionManager.target)

        const SwapRouter = await hre.ethers.getContractFactory('HyperindexV3Router')
        router = await SwapRouter.deploy(factory.target, weth.target)
        await router.waitForDeployment()
        console.log('SwapRouter deployed to:', router.target)

        const QuoterV2 = await hre.ethers.getContractFactory('QuoterV2')
        quoter = await QuoterV2.deploy(factory.target, weth.target)
        await quoter.waitForDeployment()
        console.log('QuoterV2 deployed to:', quoter.target)
    })

    it('computeAddress', async function () {
        initCodeHash = await factory.POOL_INIT_CODE_HASH()
        console.log('initCodeHash:', initCodeHash)
        const computeAddress = computePoolAddress({
            factoryAddress: factory.target,
            tokenA: USDT_TOKEN,
            tokenB: MEME_TOKEN,
            fee: FeeAmount.LOWEST,
            initCodeHashManualOverride: initCodeHash
        })
        console.log('computeAddress:', computeAddress)

        let poolAddr = await router.getPool(meme.target, usdt.target, FeeAmount.LOWEST)
        console.log('poolAddr:', poolAddr)

        expect(computeAddress).to.equal(poolAddr)

        const SwapV3Pool = await hre.ethers.getContractFactory('HyperindexV3Pool')
        pool = SwapV3Pool.attach(poolAddr)

        await print()
    })

    it('createAndInitializePool', async function () {
        let [token0, token1] = USDT_TOKEN.sortsBefore(MEME_TOKEN) ? [USDT_TOKEN, MEME_TOKEN] : [MEME_TOKEN, USDT_TOKEN]
        console.log('token0:', token0.symbol, 'token1:', token1.symbol)

        const amount0 = parseUnits('10000', 18)
        const amount1 = parseUnits('2000', 6)

        const sqrtPriceX96 = encodeSqrtRatioX96(amount1, amount0)
        const tick = TickMath.getTickAtSqrtRatio(sqrtPriceX96)
        console.log('sqrtPriceX96:', sqrtPriceX96.toString(), 'tick:', tick)

        //before adding liquidity first time, needs to create and initialize pool
        await positionManager.createAndInitializePoolIfNecessary(
            token0.address, token1.address, FeeAmount.LOWEST, sqrtPriceX96.toString())

        await pool.setFeeProtocol(0, 5)

        console.log('done')
    })

    it('mint', async function () {
        const user = accounts[1]
        const amount0 = parseUnits('2000', 18)
        const amount1 = parseUnits('2000', 6)
        await meme.connect(user).approve(positionManager.target, amount0)
        await usdt.connect(user).approve(positionManager.target, amount1)
        console.log('approved')

        const liquidity = await pool.liquidity()
        const sqrtPriceX96 = encodeSqrtRatioX96(amount1, amount0)
        const tick = TickMath.getTickAtSqrtRatio(sqrtPriceX96)
        console.log('sqrtPriceX96:', sqrtPriceX96.toString(), 'tick:', tick)

        const tickSpacing = parseInt(await factory.feeAmountTickSpacing(FeeAmount.LOWEST))
        console.log('tickSpacing:', tickSpacing)
        const tickLower = nearestUsableTick(tick - tickSpacing * 20, tickSpacing)
        const tickUpper = nearestUsableTick(tick + tickSpacing * 20, tickSpacing)
        console.log('tickLower:', tickLower, 'tickUpper:', tickUpper)

        const configuredPool = new Pool(
            USDT_TOKEN,
            MEME_TOKEN,
            FeeAmount.LOWEST,
            sqrtPriceX96.toString(),
            liquidity.toString(),
            tick,
        )
        const position = Position.fromAmounts({
            pool: configuredPool,
            tickLower: tickLower,
            tickUpper: tickUpper,
            amount0: amount0.toString(),
            amount1: amount1.toString(),
            useFullPrecision: true,
        })
        const mintOptions = {
            recipient: user.address,
            deadline: (await provider.getBlock('latest')).timestamp + 60,
            slippageTolerance: new Percent(50, 10_000),
        }
        const { calldata, value } = NonfungiblePositionManager.addCallParameters(
            position,
            mintOptions
        )
        const transaction = {
            data: calldata,
            to: positionManager.target,
            value: value,
            from: user.address
        }
        console.log('transaction:', transaction)

        const receipt = await (await user.sendTransaction(transaction)).wait()
        if (receipt.status == 1) {
            console.log('success')
        } else {
            console.log('failed', receipt)
        }

        await print()
    })

    let swapRoute
    let tokenIn
    let tokenOut
    let amountIn
    let amountOut
    it('quote', async function () {
        tokenIn = USDT_TOKEN
        tokenOut = MEME_TOKEN
        amountIn = parseUnits('100', tokenIn.decimals)
        amountOut

        let poolInfo = await getPoolInfo(USDT_TOKEN, MEME_TOKEN, FeeAmount.LOWEST)
        let pool = new Pool(
            USDT_TOKEN,
            MEME_TOKEN,
            FeeAmount.LOWEST,
            poolInfo.sqrtPriceX96.toString(),
            poolInfo.liquidity.toString(),
            parseInt(poolInfo.tick)
        )

        swapRoute = new Route(
            [pool],
            tokenIn,
            tokenOut
        )

        let { calldata } = SwapQuoter.quoteCallParameters(
            swapRoute,
            CurrencyAmount.fromRawAmount(
                tokenIn,
                amountIn.toString()
            ),
            TradeType.EXACT_INPUT,
            {
                useQuoterV2: true,
            }
        )

        let quoteCallReturnData = await provider.call({
            to: quoter.target,
            data: calldata,
        })

        amountOut = AbiCoder.defaultAbiCoder().decode(['uint256'], quoteCallReturnData)[0]
        console.log('amountOut:', formatUnits(amountOut, tokenOut.decimals))
    })

    async function getPoolInfo(tokenA, tokenB, tradeFee) {
        let currentPoolAddress = computePoolAddress({
            factoryAddress: factory.target,
            tokenA: tokenA,
            tokenB: tokenB,
            fee: tradeFee,
            initCodeHashManualOverride: initCodeHash
        })

        console.log('getPoolInfo currentPoolAddress:', currentPoolAddress)

        let poolContract = new ethers.Contract(
            currentPoolAddress,
            IUniswapV3PoolABI.abi,
            provider
        )

        let [token0, token1, fee, tickSpacing, liquidity, slot0] =
            await Promise.all([
                poolContract.token0(),
                poolContract.token1(),
                poolContract.fee(),
                poolContract.tickSpacing(),
                poolContract.liquidity(),
                poolContract.slot0(),
            ])

        return {
            token0,
            token1,
            fee,
            tickSpacing,
            liquidity,
            sqrtPriceX96: slot0[0],
            tick: slot0[1],
        }
    }

    it('swap', async function () {
        const user = accounts[2]
        await usdt.connect(user).approve(router.target, parseUnits('1000', 6))
        console.log('approved')

        const uncheckedTrade = Trade.createUncheckedTrade({
            route: swapRoute,
            inputAmount: CurrencyAmount.fromRawAmount(
                swapRoute.input,
                amountIn.toString()
            ),
            outputAmount: CurrencyAmount.fromRawAmount(
                swapRoute.output,
                amountOut.toString()
            ),
            tradeType: TradeType.EXACT_INPUT,
        })

        const options = {
            slippageTolerance: new Percent(1, 10000),
            deadline: (await provider.getBlock('latest')).timestamp + 60,
            recipient: user.address
        }
        const methodParameters = SwapRouter.swapCallParameters([uncheckedTrade], options)

        const transaction = {
            data: methodParameters.calldata,
            to: router.target,
            value: methodParameters.value,
            from: user.address
        }
        const txRes = await user.sendTransaction(transaction)

        console.log('done', txRes.hash)
        await print()
    })

    it('collectFees', async function () {
        const user = accounts[1]

        //Fetching Positions
        const numPositions = await positionManager.balanceOf(user.address)
        const calls = []
        for (let i = 0; i < numPositions; i++) {
            calls.push(
                positionManager.tokenOfOwnerByIndex(user.address, i)
            )
        }
        const positionIds = await Promise.all(calls)
        const positionCalls = []
        let positionId
        for (positionId of positionIds) {
            console.log('tokenId(positionId):', positionId)
            // console.log('tokenURI:', await positionManager.tokenURI(positionId))
            // console.log('positionInfo:', (await positionManager.positions(positionId)).toObject())
        }

        let [token0, token1] = USDT_TOKEN.sortsBefore(MEME_TOKEN) ? [USDT_TOKEN, MEME_TOKEN] : [MEME_TOKEN, USDT_TOKEN]
        const position = (await positionManager.positions(positionId)).toObject()
        console.log('position:', position)
        const collectOptions = {
            tokenId: positionId.toString(),
            expectedCurrencyOwed0: CurrencyAmount.fromRawAmount(
                token0,
                JSBI.BigInt(position.tokensOwed0.toString())
            ),
            expectedCurrencyOwed1: CurrencyAmount.fromRawAmount(
                token1,
                JSBI.BigInt(position.tokensOwed1.toString())
            ),
            recipient: user.address
        }
        const { calldata, value } = NonfungiblePositionManager.collectCallParameters(collectOptions)
        const transaction = {
            data: calldata,
            to: positionManager.target,
            value: value,
            from: user.address
        }
        const txRes = await user.sendTransaction(transaction)
        console.log('done', txRes.hash)
        await print()
    })

    it('collectProtocol', async function () {
        const user = accounts[0]

        const fees = await pool.protocolFees()
        console.log('protocolFees:', fees)

        await pool.connect(user).collectProtocol(
            user.address, fees[0], fees[1]
        )
        console.log('done')
        await print()
    })

    function encodeSqrtRatioX96(amount1, amount0) {
        const numerator = JSBI.leftShift(JSBI.BigInt(amount1.toString()), JSBI.BigInt(192))
        const denominator = JSBI.BigInt(amount0.toString())
        const ratioX192 = JSBI.divide(numerator, denominator)
        return sqrt(ratioX192)
    }

    async function print() {
        console.log('')
        for (let i = 0; i < 3; i++) {
            console.log('account' + i + ':',
                formatUnits(await usdt.balanceOf(accounts[i].address), 6) + ' USDT\t',
                formatUnits(await meme.balanceOf(accounts[i].address), 18) + ' MEME\t'
            )
        }
        console.log('pool:',
            formatUnits(await usdt.balanceOf(pool.target), 6) + ' USDT\t',
            formatUnits(await meme.balanceOf(pool.target), 18) + ' MEME\t'
        )
        console.log('')
    }
})