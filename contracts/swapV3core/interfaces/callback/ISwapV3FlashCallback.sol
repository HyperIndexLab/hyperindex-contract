// SPDX-License-Identifier: GPL-2.0-or-later
pragma solidity ^0.8.15;

/// @title Callback for ISwapV3PoolActions#flash
/// @notice Any contract that calls ISwapV3PoolActions#flash must implement this interface
interface ISwapV3FlashCallback {
    /// @notice Called to `msg.sender` after transferring to the recipient from ISwapV3Pool#flash.
    /// @dev In the implementation you must repay the pool the tokens sent by flash plus the computed fee amounts.
    /// The caller of this method must be checked to be a SwapV3Pool deployed by the canonical SwapV3Factory.
    /// @param fee0 The fee amount in token0 due to the pool by the end of the flash
    /// @param fee1 The fee amount in token1 due to the pool by the end of the flash
    /// @param data Any data passed through by the caller via the ISwapV3PoolActions#flash call
    function swapV3FlashCallback(
        uint256 fee0,
        uint256 fee1,
        bytes calldata data
    ) external;
}
