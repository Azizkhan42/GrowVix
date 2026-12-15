import SupportTicket from '../../models/SupportTicket.js';
import User from '../../models/User.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import { logAdminAction } from '../../middleware/adminMiddleware.js';

export const getSupportTickets = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, priority } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter)
        .populate('userId', 'name email plan')
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      SupportTicket.countDocuments(filter),
    ]);

    res.json({
      tickets,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Support Tickets] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const createSupportTicket = async (req, res) => {
  try {
    const { userId, subject, description, priority } = req.body;

    if (!subject || !description) {
      return res.status(400).json({ message: 'Subject and description are required' });
    }

    const ticket = await SupportTicket.create({
      userId: userId || req.user.id,
      subject,
      description,
      status: 'open',
      priority: priority || 'medium',
    });

    res.status(201).json({ message: 'Support ticket created', ticket });
  } catch (error) {
    console.error('[Admin Create Support Ticket] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateSupportTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { status, priority, adminNotes, assignedTo } = req.body;

    const ticket = await SupportTicket.findById(ticketId);
    if (!ticket) return res.status(404).json({ message: 'Support ticket not found' });

    if (status) ticket.status = status;
    if (priority) ticket.priority = priority;
    if (adminNotes) ticket.adminNotes = [...(ticket.adminNotes || []), adminNotes];
    if (assignedTo) ticket.assignedTo = assignedTo;

    if (status === 'resolved') ticket.resolvedAt = new Date();
    if (status === 'closed') ticket.closedAt = new Date();

    await ticket.save();

    await logAdminAction(req.user.id, 'update_support_ticket', 'SupportTicket', ticketId, {
      status,
      priority,
    }, true);

    res.json({ message: 'Support ticket updated', ticket });
  } catch (error) {
    console.error('[Admin Update Support Ticket] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const deleteSupportTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const ticket = await SupportTicket.findById(ticketId);
    if (!ticket) return res.status(404).json({ message: 'Support ticket not found' });

    await ticket.deleteOne();

    await logAdminAction(req.user.id, 'delete_support_ticket', 'SupportTicket', ticketId, {
      subject: ticket.subject,
    }, true);

    res.json({ message: 'Support ticket deleted' });
  } catch (error) {
    console.error('[Admin Delete Support Ticket] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getSupportStats = async (req, res) => {
  try {
    const [
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      ticketsByPriority,
    ] = await Promise.all([
      SupportTicket.countDocuments({}),
      SupportTicket.countDocuments({ status: 'open' }),
      SupportTicket.countDocuments({ status: 'in_progress' }),
      SupportTicket.countDocuments({ status: 'resolved' }),
      SupportTicket.countDocuments({ status: 'closed' }),
      SupportTicket.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    ]);

    res.json({
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      closedTickets,
      ticketsByPriority,
    });
  } catch (error) {
    console.error('[Admin Support Stats] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
