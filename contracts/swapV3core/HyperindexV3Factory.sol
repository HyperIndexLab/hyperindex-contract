// SPDX-License-Identifier: BUSL-1.1
pragma solidity ^0.8.15;

import {ISwapV3Factory} from './interfaces/ISwapV3Factory.sol';

import {SwapV3PoolDeployer} from './SwapV3PoolDeployer.sol';
import {NoDelegateCall} from './NoDelegateCall.sol';

import {HyperindexV3Pool} from './HyperindexV3Pool.sol';

/// @title Canonical Swap V3 factory
/// @notice Deploys Swap V3 pools and manages ownership and control over pool protocol fees
contract HyperindexV3Factory is ISwapV3Factory, SwapV3PoolDeployer, NoDelegateCall {

    bytes32 public constant POOL_INIT_CODE_HASH = keccak256(abi.encodePacked(type(HyperindexV3Pool).creationCode));

    /// @inheritdoc ISwapV3Factory
    address public override owner;

    /// @inheritdoc ISwapV3Factory
    mapping(uint24 => int24) public override feeAmountTickSpacing;
    /// @inheritdoc ISwapV3Factory
    mapping(address => mapping(address => mapping(uint24 => address))) public override getPool;

    constructor() {
        owner = msg.sender;
        emit OwnerChanged(address(0), msg.sender);

        feeAmountTickSpacing[100] = 2; //LOWEST
        emit FeeAmountEnabled(100, 2);
        feeAmountTickSpacing[500] = 10; //LOW
        emit FeeAmountEnabled(500, 10);
        feeAmountTickSpacing[3000] = 60; //MEDIUM
        emit FeeAmountEnabled(3000, 60);
        feeAmountTickSpacing[10000] = 200; //HIGH
        emit FeeAmountEnabled(10000, 200);
    }

    /// @inheritdoc ISwapV3Factory
    function createPool(
        address tokenA,
        address tokenB,
        uint24 fee
    ) external override noDelegateCall returns (address pool) {
        require(tokenA != tokenB);
        (address token0, address token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(token0 != address(0));
        int24 tickSpacing = feeAmountTickSpacing[fee];
        require(tickSpacing != 0);
        require(getPool[token0][token1][fee] == address(0));
        pool = deploy(address(this), token0, token1, fee, tickSpacing);
        getPool[token0][token1][fee] = pool;
        // populate mapping in the reverse direction, deliberate choice to avoid the cost of comparing addresses
        getPool[token1][token0][fee] = pool;
        emit PoolCreated(token0, token1, fee, tickSpacing, pool);
    }

    /// @inheritdoc ISwapV3Factory
    function setOwner(address _owner) external override {
        require(msg.sender == owner);
        emit OwnerChanged(owner, _owner);
        owner = _owner;
    }

    /// @inheritdoc ISwapV3Factory
    function enableFeeAmount(uint24 fee, int24 tickSpacing) public override {
        require(msg.sender == owner);
        require(fee < 1000000);
        // tick spacing is capped at 16384 to prevent the situation where tickSpacing is so large that
        // TickBitmap#nextInitializedTickWithinOneWord overflows int24 container from a valid tick
        // 16384 ticks represents a >5x price change with ticks of 1 bips
        require(tickSpacing > 0 && tickSpacing < 16384);
        require(feeAmountTickSpacing[fee] == 0);

        feeAmountTickSpacing[fee] = tickSpacing;
        emit FeeAmountEnabled(fee, tickSpacing);
    }
}
