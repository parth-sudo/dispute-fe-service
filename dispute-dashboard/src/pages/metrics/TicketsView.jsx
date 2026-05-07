import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Clock,
  Inbox,
  UserCheck,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getTicketsSummary, getTicketsList } from '../../services/api';
import { useToast } from '../../hooks/useToast';

const TICKET_TYPES = ['Open', 'Accepted', 'Rejected', 'InProgress', 'All'];

const SummaryCard = ({ title, value, icon: Icon, color, subtitle }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="card"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-600">{title}</p>
        <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
        {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
    </div>
  </motion.div>
);

export default function TicketsView() {
  const { error: showError } = useToast();
  const [viewMode, setViewMode] = useState('ops'); // 'ops' or 'merchant'
  const [ticketType, setTicketType] = useState('All');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ['tickets-summary', viewMode, ticketType],
    queryFn: () => getTicketsSummary({ view_mode: viewMode, ticket_type: ticketType }),
    onError: (err) => showError(err.message),
  });

  const { data: ticketsData, isLoading: ticketsLoading } = useQuery({
    queryKey: ['tickets-list', viewMode, ticketType, page],
    queryFn: () =>
      getTicketsList({
        view_mode: viewMode,
        ticket_type: ticketType,
        page,
        page_size: pageSize,
      }),
    onError: (err) => showError(err.message),
  });

  const summary = summaryData?.summary || {};
  const tickets = ticketsData?.tickets || [];
  const totalPages = ticketsData?.total_pages || 1;

  return (
    <div className="space-y-6">
      {/* Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        <div className="flex flex-wrap gap-4 items-center">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('ops')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                viewMode === 'ops'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Ops Action
            </button>
            <button
              onClick={() => setViewMode('merchant')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                viewMode === 'merchant'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Merchant Action
            </button>
          </div>

          {/* Ticket Type Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Filter:</span>
            <select
              value={ticketType}
              onChange={(e) => {
                setTicketType(e.target.value);
                setPage(1);
              }}
              className="input-field py-1.5 w-32"
            >
              {TICKET_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>
      </motion.div>

      {/* Summary Cards */}
      {summaryLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-24 animate-pulse bg-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <SummaryCard
            title="Priority (TAT < 2 days)"
            value={summary.priority || 0}
            subtitle="Requires immediate attention"
            icon={AlertTriangle}
            color="bg-red-500"
          />
          <SummaryCard
            title="Intermediate (TAT 2-5 days)"
            value={summary.intermediate || 0}
            subtitle="Standard priority"
            icon={Clock}
            color="bg-yellow-500"
          />
          <SummaryCard
            title="New Tickets"
            value={summary.new_tickets || 0}
            subtitle="Created today"
            icon={Inbox}
            color="bg-blue-500"
          />
          {viewMode === 'ops' && (
            <SummaryCard
              title="Ops Action Required"
              value={summary.ops_action_required || 0}
              subtitle="Awaiting operator response"
              icon={UserCheck}
              color="bg-purple-500"
            />
          )}
        </div>
      )}

      {/* Tickets Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card overflow-hidden"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Dispute Tickets
          </h3>
          <span className="text-sm text-gray-500">
            Showing {(page - 1) * pageSize + 1} -{' '}
            {Math.min(page * pageSize, ticketsData?.total || 0)} of{' '}
            {ticketsData?.total || 0}
          </span>
        </div>

        {ticketsLoading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          </div>
        ) : tickets.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dispute ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      MID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Stage
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Merchant Action
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ops Action
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      TAT
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created At
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tickets.map((ticket, index) => (
                    <motion.tr
                      key={ticket.dispute_id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.02 }}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-primary-600">
                        {ticket.dispute_id}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {ticket.mid}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {ticket.dispute_type}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {ticket.dispute_stage}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            ticket.dispute_status === 'OPEN'
                              ? 'bg-blue-100 text-blue-800'
                              : ticket.dispute_status === 'RESOLVED'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {ticket.dispute_status}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {ticket.merchant_action || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {ticket.ops_action || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        <span
                          className={`${
                            ticket.tat < 2
                              ? 'text-red-600 font-medium'
                              : ticket.tat <= 5
                              ? 'text-yellow-600'
                              : 'text-green-600'
                          }`}
                        >
                          {ticket.tat} days
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        ₹{Number(ticket.txn_amount).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                        {new Date(ticket.created_at).toLocaleDateString('en-IN')}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="text-center py-12">
            <Inbox className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No tickets found</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
