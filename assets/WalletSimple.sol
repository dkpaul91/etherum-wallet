pragma solidity ^0.4.24;

library ECRecovery {

  /**
   * @dev Recover signer address from a message by using their signature
   * @param hash bytes32 message, the hash is the signed message. What is recovered is the signer address.
   * @param sig bytes signature, the signature is generated using web3.eth.sign()
   */
  function recover(bytes32 hash, bytes sig)
    internal
    pure
    returns (address)
  {
    bytes32 r;
    bytes32 s;
    uint8 v;

    // Check the signature length
    if (sig.length != 65) {
      return (address(0));
    }

    // Divide the signature in r, s and v variables
    // ecrecover takes the signature parameters, and the only way to get them
    // currently is to use assembly.
    // solium-disable-next-line security/no-inline-assembly
    assembly {
      r := mload(add(sig, 32))
      s := mload(add(sig, 64))
      v := byte(0, mload(add(sig, 96)))
    }

    // Version of signature should be 27 or 28, but 0 and 1 are also possible versions
    if (v < 27) {
      v += 27;
    }

    // If the version is correct return the signer address
    if (v != 27 && v != 28) {
      return (address(0));
    } else {
      // solium-disable-next-line arg-overflow
      return ecrecover(hash, v, r, s);
    }
  }

  /**
   * toEthSignedMessageHash
   * @dev prefix a bytes32 value with "\x19Ethereum Signed Message:"
   * and hash the result
   */
  function toEthSignedMessageHash(bytes32 hash)
    internal
    pure
    returns (bytes32)
  {
    // 32 is the length in bytes of hash,
    // enforced by the type signature above
    return keccak256(
      abi.encodePacked("\x19Ethereum Signed Message:\n32", hash)
    );
  }
}


contract ERC20Interface {
    function balanceOf(address who) constant returns (uint);
    function transfer(address _to, uint256 _value);
}
/**
 * Contract that will forward any incoming Ether to the creator of the contract
 */
contract Forwarder {
  // Address to which any funds sent to this contract will be forwarded
  address public parentAddress;
  event ForwarderDeposited(address from, uint value, bytes data);
  event TokenFlushed(address tokenContractAddress, uint256 value);

  /**
   * Create the contract, and sets the destination address to that of the creator
   */
  function Forwarder() public {
    parentAddress = msg.sender;
  }

  /**
   * Modifier that will execute internal code block only if the sender is the parent address
   */
  modifier onlyParent {
    if (msg.sender != parentAddress) {
      revert();
    }
    _;
  }

  /**
   * Default function; Gets called when Ether is deposited, and forwards it to the parent address
   */
  function() public payable {
    // throws on failure
    parentAddress.transfer(msg.value);
    // Fire off the deposited event if we can forward it
    ForwarderDeposited(msg.sender, msg.value, msg.data);
  }
  
  function updateOwner(address _owner) public onlyParent {
      parentAddress = _owner;
  }

  /**
   * Execute a token transfer of the full balance from the forwarder token to the parent address
   * @param tokenContractAddress the address of the erc20 token contract
   */
  function flushTokens(address tokenContractAddress) public onlyParent {
    ERC20Interface instance = ERC20Interface(tokenContractAddress);
    var forwarderAddress = address(this);
    var forwarderBalance = instance.balanceOf(forwarderAddress);
    if (forwarderBalance == 0) {
      return;
    }
    instance.transfer(parentAddress, forwarderBalance);
    emit TokenFlushed(tokenContractAddress, forwarderBalance);    
  }

  /**
   * It is possible that funds were sent to this address before the contract was deployed.
   * We can flush those funds to the parent address.
   */
  function flush() public {
    // throws on failure
    parentAddress.transfer(this.balance);
  }
}

contract WalletSimple {
    
    bool public safeMode = false;
    address coldWallet;
    address[] hardwareWallet;
    address controller;
    uint256 signerExpireTime;
    string public name;
    
    event SafeModeActivated(address msgSender);
    event SafeModeDeactivated(address msgSender);
    event ForwarderGenerated(address forwarder, address msgSender);
    event TransactedMultiSig(
        address msgSender, // Address of the sender of the message initiating the transaction
        address otherSigner, // Address of the signer (second signature) used to initiate the transaction
        bytes32 operation, // Operation hash (see Data Formats)
        address toAddress, // The address the transaction was sent to
        uint value, // Amount of Wei sent to the address
        bytes data // Data sent when invoking the transaction
    );
    event Deposited(address from, uint value, bytes data);
    event TransactedMultiSigToken(
        address msgSender, 
        address otherSigner, 
        bytes32 operation, 
        address toAddress, 
        uint value, 
        address tokenContractAddress
    );
    event UpdateColdWallet(address coldWallet, address signer);
    event UpdateHardwareWallet(address hardwareWallet, address signer);
    
    constructor (address cw, address[] hw) public {
        name = 'Proassetz';
        require(hw.length == 2);
        require(hw[0] != hw[1]);
        
        coldWallet = cw;
        hardwareWallet = hw;
        controller = msg.sender;
        emit UpdateColdWallet(cw, msg.sender);
        signerExpireTime = block.timestamp + 2592000;
        for(uint i = 0; i< hardwareWallet.length; i++) {
            emit UpdateHardwareWallet(hardwareWallet[i], msg.sender);
        }
    }

    function() public payable {
      if (msg.value > 0) {
        // Fire deposited event if we are receiving funds
        emit Deposited(msg.sender, msg.value, msg.data);
      }
    }
    
    function isSigner(address signer) public view returns (bool) {
    // Iterate through all signers on the wallet and
        if(signer == controller || signer == coldWallet) {
            return true;
        } else {
            for (uint i = 0; i < hardwareWallet.length; i++) {
                if(signer == hardwareWallet[i]) {
                    return true;
                }
            }
        }
        return false;
    }
    
      /**
       * Modifier that will execute internal code block only if the sender is an authorized signer on this wallet
       */
    modifier onlySigner {
        if (!isSigner(msg.sender)) {
          revert();
        }
        _;
    }
    
    function isColdWallet(address signer)  public view returns (bool) {
         if(signer == coldWallet) {
            return true;
        }
        return false;
    }
    
    function isHardwareWallet(address signer)  public view returns (bool) {
        for (uint i = 0; i < hardwareWallet.length; i++) {
            if(signer == hardwareWallet[i]) {
                return true;
            }
        }
        return false;
    }
      
    function createForwarder() public onlySigner returns (address) {
        address forwarder = address(new Forwarder());
        emit ForwarderGenerated(forwarder, msg.sender);
        return forwarder;
    }
    
    function sendMultiSig(
      address toAddress,
      uint value,
      bytes data,
      uint expireTime,
      bytes signature
    ) public onlySigner payable {
        // Verify the other signer
        
        var operationHash = keccak256("ETHER", toAddress, value, data);
        
        var signedMessage = ECRecovery.toEthSignedMessageHash(operationHash);
        
        var otherSigner = verifyMultiSig(signedMessage, signature, expireTime);
    
        // Success, send the transaction
        if (!(toAddress.call.value(value)(data))) {
            // Failed executing transaction
            revert();
        }
        emit TransactedMultiSig(msg.sender, otherSigner, operationHash, toAddress, value, data);  
        
    }

    
    function multiSigToken(
        address toAddress,
        uint value,
        bytes signature,
        uint expireTime,
        address tokenContractAddress
    ) public onlySigner {
       
        var operationHash = keccak256("TOKEN", toAddress, value, tokenContractAddress);
    
        var signedMessage = ECRecovery.toEthSignedMessageHash(operationHash);
        
        var otherSigner = verifyMultiSig(signedMessage, signature, expireTime);
        
        ERC20Interface instance = ERC20Interface(tokenContractAddress);
    
        // Success, send the transaction
        instance.transfer(toAddress, value);
          
        emit TransactedMultiSigToken(msg.sender, otherSigner, operationHash, toAddress, value, tokenContractAddress); 
    }
  
  function verifyMultiSig(
      bytes32 operationHash,
      bytes signature,
      uint expireTime
  ) private returns (address) {
      
    // Verify that the transaction has not expired
    if (expireTime < block.timestamp) {
      // Transaction expired
      revert();
    }

    var otherSigner = ECRecovery.recover(operationHash, signature);

    if (!isHardwareWallet(otherSigner) && !isColdWallet(otherSigner)) {
      // Other signer not on this wallet or operation does not match arguments
      revert();
    }
    if(isColdWallet(otherSigner) && signerExpireTime < block.timestamp) {
        revert();
    }
    if (otherSigner == msg.sender) {
      // Cannot approve own transaction
      revert();
    }

    return otherSigner;
  }
  
  function flushForwarderTokens(
    address forwarderAddress, 
    address tokenContractAddress
  ) public onlySigner {
    Forwarder forwarder = Forwarder(forwarderAddress);
    forwarder.flushTokens(tokenContractAddress);
  }
  
  function updateForwarderOwner(
    address[] forwarders,
    address newOwner
  ) public onlySigner {
      for(uint i = 0; i < forwarders.length; i++) {
          Forwarder forwarder = Forwarder(forwarders[i]);
          forwarder.updateOwner(newOwner);
      }
  }
  
  function activateSafeMode() public onlySigner{
    safeMode = true;
    SafeModeActivated(msg.sender);
  }
  
  function deactivateSafeMode() public onlySigner {
      
      safeMode = false;
      emit SafeModeDeactivated(msg.sender);
  }
  
  function updateColdWallet(address cw, bytes signature) public {
      var operationHash = keccak256('Signer Update');
    
      var signedMessage = ECRecovery.toEthSignedMessageHash(operationHash);
      
      var otherSigner = ECRecovery.recover(signedMessage, signature);
      
      if(!isHardwareWallet(otherSigner)) {
          revert();
      }
      
      coldWallet = cw;

      emit UpdateColdWallet(cw, otherSigner);
      signerExpireTime = block.timestamp + 2592000;
  }
  
  function updateHardwareWallet(address hw, bytes signature) public {
      var operationHash = keccak256('Hardware wallet Update');
    
      var signedMessage = ECRecovery.toEthSignedMessageHash(operationHash);
      
      var otherSigner = ECRecovery.recover(signedMessage, signature);
      
      if(!isHardwareWallet(otherSigner)) {
          revert();
      }
      
      if(isHardwareWallet(hw)) {
         revert(); 
      }
      
      for (uint i = 0; i < hardwareWallet.length; i++) {
          if(hw != hardwareWallet[i] && otherSigner != hardwareWallet[i]){
               hardwareWallet[i] = hw;
          }
      }

      emit UpdateHardwareWallet(hw, otherSigner);
  }
  
}