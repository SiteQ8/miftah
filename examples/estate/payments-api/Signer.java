package example.payments;

import java.security.KeyPairGenerator;
import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;

/** Signs and sends payment instructions to partners. */
class Signer {
  void prepare() throws Exception {
    KeyPairGenerator keys = KeyPairGenerator.getInstance("RSA");
    keys.initialize(2048);
    KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
    Cipher cipher = Cipher.getInstance("DESede/CBC/PKCS5Padding");
  }
}
