const Ajv = require('ajv');
const addFormats = require('ajv-formats');

class ValidationEngine {
  constructor() {
    this.ajv = new Ajv({ allErrors: true, coerceTypes: true });
    addFormats(this.ajv);
    this.schemas = new Map();
  }

  registerSchema(serviceName, schema) {
    this.schemas.set(serviceName, schema);
    this.ajv.addSchema(schema, serviceName);
  }

  validateConfig(config) {
    const serviceName = config.serviceName;
    if (!serviceName) {
      return { valid: false, errors: ['Missing serviceName field'] };
    }

    const schema = this.schemas.get(serviceName);
    if (!schema) {
      return { valid: false, errors: [`No validation schema registered for ${serviceName}`] };
    }

    const validate = this.ajv.getSchema(serviceName);
    const valid = validate(config);

    return {
      valid,
      errors: valid ? [] : validate.errors.map(err => 
        `${err.instancePath} ${err.message}`
      )
    };
  }

  // For real-time UI validation
  validatePartialConfig(serviceName, partialConfig) {
    const schema = this.schemas.get(serviceName);
    if (!schema) return { valid: false, errors: [`No schema for ${serviceName}`] };

    const validate = this.ajv.compile(schema);
    const valid = validate(partialConfig);

    return {
      valid,
      errors: valid ? [] : validate.errors
    };
  }
}

module.exports = ValidationEngine;