const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9][0-9\s()-]{6,19}$/;

export function validateLogin(values) {
  const errors = {};

  if (!emailPattern.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

export function validateRegistration(values) {
  const errors = {};

  if (values.fullName.trim().length < 2) {
    errors.fullName = "Enter your full name.";
  } else if (values.fullName.trim().length > 100) {
    errors.fullName = "Name must be 100 characters or fewer.";
  }

  if (!emailPattern.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (values.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (values.password.length > 72) {
    errors.password = "Password must be 72 characters or fewer.";
  }

  if (!phonePattern.test(values.phoneNumber.trim())) {
    errors.phoneNumber = "Enter a valid phone number.";
  }

  if (!["donor", "receiver"].includes(values.accountRole)) {
    errors.accountRole = "Choose Donor or Receiver.";
  }

  if (values.city.trim().length < 2) {
    errors.city = "Enter your city.";
  } else if (values.city.trim().length > 80) {
    errors.city = "City must be 80 characters or fewer.";
  }

  if (!values.acceptedTerms) {
    errors.acceptedTerms = "Please accept the community guidelines to continue.";
  }

  return errors;
}
