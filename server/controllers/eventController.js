
const Event = require("../models/eventModel");

// 1. GET ALL EVENTS
exports.getAllEvents = async (req, res) => {
  try {
    // Filtering events
    const filters = {};

    if (req.query.category) {
      filters.category = req.query.category;
    }

    if (req.query.location) {
      filters.location = req.query.location;
    }

    const events = await Event.find(filters);

    res.status(200).json(events);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// 2. GET SINGLE EVENT BY ID
exports.getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    res.status(200).json(event);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// 3. CREATE NEW EVENT
exports.createEvent = async (req, res) => {
  const {
    title,
    description,
    date,
    time,
    location,
    category,
    totalSeats,
    ticketPrice,
    imageUrl
  } = req.body;

  try {
    const event = new Event({
      title,
      description,
      date,
      time,
      location,
      category,
      totalSeats,
      ticketPrice,
      imageUrl
    });

    await event.save();

    res.status(201).json({
      message: "Event created successfully",
      event
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// 4. UPDATE EVENT
exports.updateEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    res.status(200).json({
      message: "Event updated successfully",
      event
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// 5. DELETE EVENT
exports.deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    res.status(200).json({
      message: "Event deleted successfully"
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
