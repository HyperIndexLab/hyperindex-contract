// SPDX-License-Identifier: GPL-2.0-or-later
pragma solidity ^0.8.15;

/// @title Callback for ISwapV3PoolActions#mint
/// @notice Any contract that calls ISwapV3PoolActions#mint must implement this interface
interface ISwapV3MintCallback {
    /// @notice Called to `msg.sender` after minting liquidity to a position from ISwapV3Pool#mint.
    /// @dev In the implementation you must pay the pool tokens owed for the minted liquidity.
    /// The caller of this method must be checked to be a SwapV3Pool deployed by the canonical SwapV3Factory.
    /// @param amount0Owed The amount of token0 due to the pool for the minted liquidity
    /// @param amount1Owed The amount of token1 due to the pool for the minted liquidity
    /// @param data Any data passed through by the caller via the ISwapV3PoolActions#mint call
    function swapV3MintCallback(
        uint256 amount0Owed,
        uint256 amount1Owed,
        bytes calldata data
    ) external;
}
