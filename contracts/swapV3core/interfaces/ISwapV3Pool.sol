// SPDX-License-Identifier: GPL-2.0-or-later
pragma solidity ^0.8.15;

import {ISwapV3PoolImmutables} from './pool/ISwapV3PoolImmutables.sol';
import {ISwapV3PoolState} from './pool/ISwapV3PoolState.sol';
import {ISwapV3PoolDerivedState} from './pool/ISwapV3PoolDerivedState.sol';
import {ISwapV3PoolActions} from './pool/ISwapV3PoolActions.sol';
import {ISwapV3PoolOwnerActions} from './pool/ISwapV3PoolOwnerActions.sol';
import {ISwapV3PoolErrors} from './pool/ISwapV3PoolErrors.sol';
import {ISwapV3PoolEvents} from './pool/ISwapV3PoolEvents.sol';

/// @title The interface for a Swap V3 Pool
/// @notice A Swap pool facilitates swapping and automated market making between any two assets that strictly conform
/// to the ERC20 specification
/// @dev The pool interface is broken up into many smaller pieces
interface ISwapV3Pool is
    ISwapV3PoolImmutables,
    ISwapV3PoolState,
    ISwapV3PoolDerivedState,
    ISwapV3PoolActions,
    ISwapV3PoolOwnerActions,
    ISwapV3PoolErrors,
    ISwapV3PoolEvents
{

}
