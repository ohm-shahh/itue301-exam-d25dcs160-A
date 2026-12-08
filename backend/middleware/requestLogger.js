/**
 * Logs each completed HTTP request in the exact format:
 * [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
 */
const requestLogger = (req, res, next) => {
  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedMs = Math.round(Number(process.hrtime.bigint() - startNs) / 1e6);
    const path = req.originalUrl.split('?')[0];
    console.log(`[${req.method}] [${path}] [${res.statusCode}] [${elapsedMs}ms]`);
  });

  next();
};

module.exports = requestLogger;
