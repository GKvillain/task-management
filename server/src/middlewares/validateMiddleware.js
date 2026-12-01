const validate = (schema) => {
  return (req, res, next) => {
    console.log("========== VALIDATION DEBUG ==========");
    console.log("Method:", req.method);
    console.log("URL:", req.originalUrl);
    console.log("Content-Type:", req.headers["content-type"]);
    console.log("Body:", req.body);

    const result = schema.safeParse(req.body);

    if (!result.success) {
      console.log("Validation Issues:", result.error.issues);

      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    req.body = result.data;

    console.log("Validation passed!");

    next();
  };
};

export default validate;
