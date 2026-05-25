export const asyncHandler = (theFunction) => (...args) => {
    const maybeNext = args[args.length - 1];
    const [req, res] = args;

    Promise.resolve(theFunction(...args)).catch((err) => {
        if (typeof maybeNext === "function") {
            return maybeNext(err);
        }

        console.error("asyncHandler: next is not a function", err);
        if (res && typeof res.status === "function") {
            return res.status(500).json({
                success: false,
                message: "Internal server error",
            });
        }

        throw err;
    });
};