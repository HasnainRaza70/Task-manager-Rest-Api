const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const buildTaskQuery = require('../utils/taskQuery');

const FIELDS = ['title', 'description', 'status', 'dueDate'];

// Whitelisting fields stops a client from setting or changing the task owner.
const pickFields = (body = {}) =>
  Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Another user's task looks the same as a missing one.
const findOwnTask = async (req) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) throw new AppError(404, 'Task not found');
  return task;
};

exports.createTask = async (req, res) => {
  const task = await Task.create({ ...pickFields(req.body), user: req.user._id });
  res.status(201).json(task);
};

exports.getTasks = async (req, res) => {
  const { filter, sort, page, limit, skip } = buildTaskQuery(req.query, req.user._id);
  const [tasks, total] = await Promise.all([
    Task.find(filter).sort(sort).skip(skip).limit(limit),
    Task.countDocuments(filter),
  ]);
  res.json({ tasks, page, limit, total, totalPages: Math.ceil(total / limit) });
};

exports.getTask = async (req, res) => res.json(await findOwnTask(req));

exports.updateTask = async (req, res) => {
  const task = await findOwnTask(req);
  task.set(pickFields(req.body));
  await task.save();
  res.json(task);
};

exports.deleteTask = async (req, res) => {
  const task = await findOwnTask(req);
  await task.deleteOne();
  res.status(204).end();
};
