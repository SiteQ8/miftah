package example.payments;

import java.security.KeyPairGenerator;
import java.security.Signature;
import javax.crypto.KeyAgreement;

/** Signs payment instructions and agrees a key with each partner. */
class Signer {
  void prepare() throws Exception {
    KeyPairGenerator keys = KeyPairGenerator.getInstance("RSA");
    keys.initialize(2048);
    Signature signature = Signature.getInstance("SHA256withRSA");

    KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
  }
}
