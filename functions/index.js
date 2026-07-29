const {setGlobalOptions} = require("firebase-functions");
const {onCall, HttpsError} = require("firebase-functions/v2/https");

const {initializeApp} = require("firebase-admin/app");
const {getAuth} = require("firebase-admin/auth");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");

// Initialize Firebase Admin SDK
initializeApp();

// Optional: limit concurrent instances to help control costs
setGlobalOptions({
  maxInstances: 10,
});

/**
 * Callable Cloud Function
 * Creates a new Firebase Authentication user and
 * corresponding Firestore document.
 *
 * Only users whose Firestore document contains
 * role: "admin" are allowed to call this function.
 */
exports.createUser = onCall(async (request) => {
  // Ensure caller is authenticated
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in first.");
  }

  const db = getFirestore();

  // Verify caller is an admin
  const adminDoc = await db.collection("users").doc(request.auth.uid).get();

  if (!adminDoc.exists) {
    throw new HttpsError("permission-denied", "Admin record not found.");
  }

  if (adminDoc.data().role !== "admin") {
    throw new HttpsError("permission-denied", "Admins only.");
  }

  const {
    email,
    password,
    firstName,
    lastName,
    college,
    role,
    isActive = true,
    contact = "",
  } = request.data;
  const allowedRoles = ["admin", "registrar", "faculty", "policy_maker"];

  if (!email || !password || !firstName || !lastName || !college || !role) {
    throw new HttpsError(
        "invalid-argument",
        "Email, password, name, college, and role are required.",
    );
  }

  if (!allowedRoles.includes(role)) {
    throw new HttpsError("invalid-argument", "Invalid role.");
  }

  if (password.length < 8) {
    throw new HttpsError(
        "invalid-argument",
        "Password must contain at least 8 characters.",
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  try {
    const userRecord = await getAuth().createUser({
      email: normalizedEmail,
      password,
      displayName: `${firstName.trim()} ${lastName.trim()}`,
      disabled: !isActive,
    });

    await db.collection("users").doc(userRecord.uid).set({
      email: normalizedEmail,
      role,
      isActive,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      displayName: `${firstName.trim()} ${lastName.trim()}`,
      college,
      contact: contact.trim(),
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      success: true,
      uid: userRecord.uid,
      message: "User created successfully.",
    };
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    if (error.code === "auth/email-already-exists") {
      throw new HttpsError(
          "already-exists", "An account already uses this email.",
      );
    }
    throw new HttpsError("internal", "Unable to create the user.");
  }
});
