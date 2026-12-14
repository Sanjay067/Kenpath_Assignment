import {
  listUserReadings,
  addReading,
  editReading,
  removeReading,
} from '../services/readingService.js';
import {
  validateReadingInput,
  parseReadingId,
  validateDateFilters,
  validatePaginationParams,
} from '../validators/readingValidator.js';

// GET /api/readings

export async function list(req, res) {
  const filters = validateDateFilters(req.query);
  const pagination = validatePaginationParams(req.query);
  const result = await listUserReadings({
    userId: req.user.id,
    ...filters,
    ...pagination,
  });
  res.status(200).json(result);
}

// POST /api/readings
export async function create(req, res) {
  const input = validateReadingInput(req.body);
  const reading = await addReading({
    userId: req.user.id,
    ...input,
  });
  res.status(201).json({ reading });
}

// PUT /api/readings/:id
export async function update(req, res) {
  const id = parseReadingId(req.params.id);
  const input = validateReadingInput(req.body);
  const reading = await editReading({
    id,
    userId: req.user.id,
    ...input,
  });
  res.status(200).json({ reading });
}

// DELETE /api/readings/:id
export async function remove(req, res) {
  const id = parseReadingId(req.params.id);
  const reading = await removeReading({
    id,
    userId: req.user.id,
  });
  res.status(200).json({ message: 'Reading deleted.', reading });
}
