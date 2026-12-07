const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const router = require("express").Router();
const User = require("../models/User");
const RememberedDevice = require("../models/RememberedDevice");
const sendEmail = require("../utils/sendEmail");

const normalizeEmail = (value) => String(value || "").trim().toLowerCase();
const otpDigest = (email, otp) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${email}:${otp}`).digest("hex");
const deviceDigest = (secret) => crypto.createHash("sha256").update(secret).digest("hex");
const deviceExpiration = () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
const deviceKey = (secret) => typeof secret === "string" && /^[a-f0-9]{64}$/.test(secret) ? deviceDigest(secret) : null;
const noCache = (res) => res.set("Cache-Control", "no-store");

function userSession(user) {
  const token = jwt.sign(
    { sub: String(user._id), email: user.email, role: "user" },
    process.env.JWT_SECRET,
    { algorithm: "HS256", expiresIn: "2h", issuer: "nexcart-api", audience: "nexcart-web" }
  );
  return { token, user: { _id: user._id, email: user.email, name: user.name, phone: user.phone } };
}

router.post("/send-otp", async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    await User.findOneAndUpdate(
      { email },
      {
        $set: { otpHash: otpDigest(email, otp), otpExpiresAt: new Date(Date.now() + 10 * 60 * 1000), otpAttempts: 0 },
        $setOnInsert: { email },
        $unset: { otp: "" },
      },
      { upsert: true, new: true, runValidators: true }
    );
    await sendEmail(email, otp);
    return res.json({ message: "If the address can receive email, an OTP has been sent" });
  } catch (error) {
    return next(error);
  }
});

router.post("/verify-otp", async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = req.body?.otp;
    if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const challenge = await User.findOne({ email }).select("+otpHash +otpExpiresAt +otpAttempts");
    if (!challenge?.otpHash || !challenge.otpExpiresAt) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    const activeChallenge = {
      _id: challenge._id,
      otpHash: challenge.otpHash,
      otpExpiresAt: { $eq: challenge.otpExpiresAt, $gt: new Date() },
      otpAttempts: { $lt: 5 },
    };
    const supplied = Buffer.from(otpDigest(email, otp), "hex");
    const expected = Buffer.from(challenge.otpHash, "hex");
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
      await User.updateOne(activeChallenge, { $inc: { otpAttempts: 1 } });
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const user = await User.findOneAndUpdate(activeChallenge, {
      $set: { isVerified: true, otpAttempts: 0 },
      $unset: { otpHash: "", otpExpiresAt: "" },
    }, { new: true });
    if (!user) return res.status(400).json({ message: "Invalid or expired OTP" });

    const session = userSession(user);
    if (req.body.rememberDevice === true) {
      const secret = crypto.randomBytes(32).toString("hex");
      await RememberedDevice.create({ _id: deviceDigest(secret), user: user._id, expiresAt: deviceExpiration() });
      session.deviceToken = secret;
    }
    return noCache(res).json(session);
  } catch (error) {
    return next(error);
  }
});

router.post("/remembered-login", async (req, res) => {
  noCache(res);
  const key = deviceKey(req.body?.deviceToken);
  const email = normalizeEmail(req.body?.email);
  const invalid = () => res.status(401).json({ message: "Verify your email to sign in." });
  if (!key || !email || email.length > 254) return invalid();

  const active = { _id: key, expiresAt: { $gt: new Date() } };
  const device = await RememberedDevice.findOne(active);
  if (!device) return invalid();
  const user = await User.findOne({ _id: device.user, email, isVerified: true });
  if (!user) return invalid();

  const renewed = await RememberedDevice.updateOne(active, { $set: { expiresAt: deviceExpiration() } });
  if (!renewed.matchedCount) return invalid();
  return res.json(userSession(user));
});

router.post("/forget-device", async (req, res) => {
  noCache(res);
  const key = deviceKey(req.body?.deviceToken);
  if (key) await RememberedDevice.deleteOne({ _id: key });
  return res.sendStatus(204);
});

router.post("/admin-login", async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const [saltHex, expectedHex] = String(process.env.ADMIN_PASSWORD_HASH || "").split(":");
    if (!saltHex || !expectedHex || email !== normalizeEmail(process.env.ADMIN_EMAIL)) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const supplied = await new Promise((resolve, reject) => {
      crypto.scrypt(String(req.body.password || ""), Buffer.from(saltHex, "hex"), 64, (error, key) => error ? reject(error) : resolve(key));
    });
    const expected = Buffer.from(expectedHex, "hex");
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const token = jwt.sign({ sub: "admin", email, role: "admin" }, process.env.JWT_SECRET, {
      algorithm: "HS256", expiresIn: "1h", issuer: "nexcart-api", audience: "nexcart-web",
    });
    return res.json({ token });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
