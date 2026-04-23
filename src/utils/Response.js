/**
 * @description Standardized Response Helpers for BIROE v2 API
 */

/**
 * @description Format success response with data and metadata
 * @param res
 * @param data
 * @param code
 * @param message
 * @param extras
 */
export const successResponseData = (res, data, code = 1, message, extras) => {
    const response = {
        data,
        meta: {
            code,
            message
        }
    };
    if (extras) {
        Object.keys(extras).forEach((key) => {
            if ({}.hasOwnProperty.call(extras, key)) {
                response.meta[key] = extras[key];
            }
        });
    }
    return res.send(response);
};

export const successResponseWithData = (res, data, message, statusCode = 200) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data,
    });
};

export const successResponseWithoutData = (res, message, code = 1) => {
    const response = {
        meta: {
            code,
            message
        }
    };
    return res.send(response);
};

export const errorResponseWithoutData = (res, message, code = 0) => {
    const response = {
        data: null,
        meta: {
            code,
            message
        }
    };
    return res.send(response);
};

export const errorResponseData = (res, message, code = 400) => {
    const response = {
        code,
        message
    };
    return res.status(200).send(response);
};

export const validationErrorResponseData = (res, message, code = 400) => {
    const response = {
        code,
        message
    };
    return res.status(200).send(response);
};
