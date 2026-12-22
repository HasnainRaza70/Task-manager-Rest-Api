const AppError = require('./AppError');

const SORT_FIELDS = ['createdAt', 'updatedAt', 'dueDate', 'title', 'status'];
const STATUSES = ['pending', 'in-progress', 'completed'];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toPositiveInt = (value, fallback) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

// Builds a safe MongoDB query from URL parameters, always scoped to one user.
module.exports = (query, userId) => {
  const filter = { user: userId };
  const { status, search, sort = '-createdAt' } = query;

  if (status !== undefined) {
    if (!STATUSES.includes(status)) {
      throw new AppError(400, `status must be one of: ${STATUSES.join(', ')}`);
    }
    filter.status = status;
  }

  if (typeof search === 'string' && search.trim()) {
    const regex = { $regex: escapeRegex(search.trim()), $options: 'i' };
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const field = String(sort).replace(/^-/, '');
  if (!SORT_FIELDS.includes(field)) {
    throw new AppError(400, `sort must be one of: ${SORT_FIELDS.join(', ')}`);
  }

  const page = toPositiveInt(query.page, 1);
  const limit = Math.min(toPositiveInt(query.limit, 10), 100);

  // _id breaks ties so pages stay stable.
  const order = String(sort).startsWith('-') ? -1 : 1;

  return { filter, sort: { [field]: order, _id: order }, page, limit, skip: (page - 1) * limit };
};
