// SPDX-License-Identifier: GPL-2.0-or-later
pragma solidity ^0.8.15;

import '@openzeppelin/contracts/utils/Base64.sol';
import '@openzeppelin/contracts/utils/Strings.sol';
import '@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol';
import './interfaces/INonfungiblePositionManager.sol';
import './interfaces/INonfungibleTokenPositionDescriptor.sol';

/// @title Describes NFT token positions
/// @notice Produces a string containing the data URI for a JSON metadata string
contract TokenDescriptor is INonfungibleTokenPositionDescriptor {

    /// @inheritdoc INonfungibleTokenPositionDescriptor
    function tokenURI(INonfungiblePositionManager positionManager, uint256 tokenId)
        external
        view
        override
        returns (string memory)
    {
        (
            uint96 nonce,
            ,
            address token0,
            address token1,
            uint24 fee,
            int24 tickLower,
            int24 tickUpper,
            uint128 liquidity,
            ,
            ,
            ,
        ) = positionManager.positions(tokenId);

        string[9] memory parts;
        parts[0] = '<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMinYMin meet" viewBox="0 0 350 350"><style>.base { fill: white; font-family: serif; font-size: 14px; }</style><rect width="100%" height="100%" fill="black"/>';
        parts[1] = string(abi.encodePacked('<text x="40" y="100" class="base">tokenId: ', Strings.toString(tokenId), '</text>'));
        parts[2] = string(abi.encodePacked('<text x="40" y="120" class="base">nonce: ', Strings.toString(nonce), '</text>'));
        parts[3] = string(abi.encodePacked('<text x="40" y="140" class="base">token0: ', IERC20Metadata(token0).symbol(), '</text>'));
        parts[4] = string(abi.encodePacked('<text x="40" y="160" class="base">token1: ', IERC20Metadata(token1).symbol(), '</text>'));
        parts[5] = string(abi.encodePacked('<text x="40" y="180" class="base">fee: ', Strings.toString(fee), '</text>'));
        parts[6] = string(abi.encodePacked('<text x="40" y="200" class="base">tickLower: ', Strings.toString(tickLower), '</text>'));
        parts[7] = string(abi.encodePacked('<text x="40" y="220" class="base">tickUpper: ', Strings.toString(tickUpper), '</text>'));
        parts[8] = string(abi.encodePacked('<text x="40" y="240" class="base">liquidity: ', Strings.toString(liquidity), '</text></svg>'));

        string memory output = string(abi.encodePacked(parts[0], parts[1], parts[2], parts[3], parts[4]));
        output = string(abi.encodePacked(output, parts[5], parts[6], parts[7], parts[8]));
        string memory json = Base64.encode(bytes(string(abi.encodePacked('{"description":"Equalhub Liquidity Position.", "image":"data:image/svg+xml;base64,', Base64.encode(bytes(output)), '"}'))));
        output = string(abi.encodePacked('data:application/json;base64,', json));

        return output;
    }
}
