export const getAuthErrorMessage = (error: any): string => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  return error?.message || 'An unexpected authentication error occurred';
};

export default getAuthErrorMessage;
