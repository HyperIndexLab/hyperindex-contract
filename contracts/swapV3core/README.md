# Swap V3 Area

Code from [Uniswap V3](https://github.com/Uniswap/v3-core/tree/0.8/contracts) with the following modifications.

1. Change contract version to ^0.8.15 and using 0.8.27 compiler
2. UniswapV3Factory.sol line 15, add POOL_INIT_CODE_HASH
3. UniswapV3Factory.sol line 29 line 30, add LOWEST fee
4. PoolAddress.sol line 6, change POOL_INIT_CODE_HASH
5. TokenDescriptor.sol instead of NonfungibleTokenPositionDescriptor.sol
6. SwapRouter.sol line 46, private function change to public
7. UniswapV3 rename to HyperindexV3