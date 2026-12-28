package main

import (
	"crypto/ecdsa"
	"crypto/rand"
)

// Signs the token that a phone keeps after it has signed in.
func sign(key *ecdsa.PrivateKey, digest []byte) ([]byte, error) {
	return ecdsa.SignASN1(rand.Reader, key, digest)
}
