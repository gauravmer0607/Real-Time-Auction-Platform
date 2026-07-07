import Joi from "joi";

export const validateCreateAuction = (data) => {
  const schema = Joi.object({
    title: Joi.string().min(3).max(100).required(),
    description: Joi.string().min(10).max(2000).required(),
    category: Joi.string().required(),
    startingPrice: Joi.number().min(0).required(),
    reservePrice: Joi.number().min(0).optional(),
    startTime: Joi.date().greater("now").optional(),
    endTime: Joi.date()
      .greater(Joi.ref("startTime"))
      .required()
      .messages({
        "date.greater":
          '"endTime" must follow the designated start timestamp context',
      }),
  });
  return schema.validate(data);
};

export const validateUpdateAuction = (data) => {
  const schema = Joi.object({
    title: Joi.string().min(3).max(100).optional(),
    description: Joi.string().min(10).max(2000).optional(),
    category: Joi.string().optional(),
    reservePrice: Joi.number().min(0).optional(),
  });
  return schema.validate(data);
};
