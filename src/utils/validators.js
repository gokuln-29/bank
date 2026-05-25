import * as yup from 'yup';

export const passwordRule = yup
  .string()
  .min(8, 'Use at least 8 characters.')
  .matches(/[A-Z]/, 'Include at least one uppercase letter.')
  .matches(/[0-9]/, 'Include at least one number.')
  .matches(/[^A-Za-z0-9]/, 'Include at least one special character.');

export const loginSchema = yup.object({
  email: yup.string().trim().email('Enter a valid email address.').required('Email is required.'),
  password: yup.string().required('Password is required.'),
});

export const signupSchema = yup.object({
  name: yup.string().trim().min(3, 'Enter your full name.').required('Full name is required.'),
  email: yup.string().trim().email('Enter a valid email address.').required('Email is required.'),
  phone: yup
    .string()
    .matches(/^\d{10}$/, 'Phone must contain exactly 10 digits.')
    .required('Phone is required.'),
  password: passwordRule.required('Password is required.'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match.')
    .required('Confirm your password.'),
});

export const resetPasswordSchema = yup.object({
  email: yup.string().trim().email('Enter a valid email address.').required('Email is required.'),
});

export const sendMoneySchema = yup.object({
  userId: yup.string().required('Select a recipient.'),
  accountType: yup.string().oneOf(['Savings', 'Current', 'Offshore']).required('Choose an account.'),
  amount: yup
    .number()
    .typeError('Enter a valid amount.')
    .positive('Amount must be greater than zero.')
    .required('Amount is required.'),
  description: yup.string().trim().min(4, 'Description is too short.').required('Description is required.'),
  reference: yup.string().trim().min(6, 'Reference is too short.').required('Reference is required.'),
  category: yup.string().trim().required('Select a disbursement type.'),
  notes: yup.string().nullable(),
});

export const addUserSchema = yup.object({
  name: yup.string().trim().min(3, 'Enter the client name.').required('Name is required.'),
  email: yup.string().trim().email('Enter a valid email address.').required('Email is required.'),
  phone: yup
    .string()
    .matches(/^\d{10}$/, 'Phone must contain exactly 10 digits.')
    .required('Phone is required.'),
  currency: yup.string().oneOf(['USD', 'INR', 'CHF']).required('Choose a currency.'),
  initialBalance: yup
    .number()
    .typeError('Enter a valid opening balance.')
    .min(0, 'Opening balance cannot be negative.')
    .required('Opening balance is required.'),
  status: yup.string().oneOf(['active', 'frozen']).required('Choose a status.'),
  relationshipManager: yup
    .string()
    .trim()
    .min(3, 'Relationship manager name is too short.')
    .required('Relationship manager is required.'),
});

export const kycDocumentSchema = yup.object({
  docType: yup
    .string()
    .oneOf(['pan', 'aadhaar', 'passport', 'address_proof'])
    .required('Choose a document type.'),
  fileUri: yup.string().required('Pick a file to upload.'),
});

export async function getValidationErrors(schema, values) {
  try {
    await schema.validate(values, { abortEarly: false });
    return {};
  } catch (error) {
    const formErrors = {};

    if (error.inner?.length) {
      error.inner.forEach((item) => {
        if (item.path && !formErrors[item.path]) {
          formErrors[item.path] = item.message;
        }
      });
      return formErrors;
    }

    if (error.path) {
      formErrors[error.path] = error.message;
    }

    return formErrors;
  }
}
