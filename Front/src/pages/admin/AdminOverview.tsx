import { Link } from 'react-router-dom';
import { ErrorNote, Loading } from '../../components/PageState';
import { api } from '../../api';
import { useApi } from '../../lib/useApi';
import { usePageTitle } from '../../lib/usePageTitle';

const STATUS_LABEL: Record<string, string> = {
  CONFIRMED: 'Upcoming',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  INTERRUPTED: 'Interrupted',
  OVERDUE: 'Overdue',
  EXPIRED: 'Expired',
};

export default function AdminOverview() {
  usePageTitle('Overview');
  const { data, error, loading, reload } = useApi(api.admin.overview, [], { intervalMs: 15_000 });

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Lab overview</h1>
          <p>Health of the infrastructure and what students are doing right now.</p>
        </div>
      </header>

      {error && <ErrorNote message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data && (
        <>
          <div className="stats-grid">
            <div className="stat-tile">
              <strong>{data.runningSessions}</strong>
              <span>Running sessions</span>
            </div>
            <div className="stat-tile">
              <strong>{data.activeLoans}</strong>
              <span>Items on loan</span>
            </div>
            <div className={`stat-tile${data.overdueLoans > 0 ? ' stat-tile--alert' : ''}`}>
              <strong>{data.overdueLoans}</strong>
              <span>Overdue loans</span>
            </div>
            <div className={`stat-tile${data.blockedStudents > 0 ? ' stat-tile--alert' : ''}`}>
              <strong>{data.blockedStudents}</strong>
              <span>Blocked students</span>
            </div>
            <div className="stat-tile">
              <strong>{data.upcomingReservations}</strong>
              <span>Upcoming reservations</span>
            </div>
            <div className="stat-tile">
              <strong>{data.students}</strong>
              <span>Students</span>
            </div>
          </div>

          <div className="two-col">
            <section className="card">
              <div className="card-head">
                <h2 className="card-title">Equipment</h2>
                <Link to="/admin/infrastructure" className="card-link">
                  Manage
                </Link>
              </div>
              <div className="card-body">
                <div className="fleet-bar" aria-hidden="true">
                  {data.equipmentAvailable > 0 && <span className="fleet-seg fleet-seg--AVAILABLE" style={{ flexGrow: data.equipmentAvailable }} />}
                  {data.equipmentInUse > 0 && <span className="fleet-seg fleet-seg--IN_USE" style={{ flexGrow: data.equipmentInUse }} />}
                  {data.equipmentMaintenance > 0 && <span className="fleet-seg fleet-seg--MAINTENANCE" style={{ flexGrow: data.equipmentMaintenance }} />}
                </div>
                <ul className="legend">
                  <li>
                    <span className="legend-dot fleet-seg--AVAILABLE" aria-hidden="true" />
                    <span>Available</span>
                    <strong>{data.equipmentAvailable}</strong>
                  </li>
                  <li>
                    <span className="legend-dot fleet-seg--IN_USE" aria-hidden="true" />
                    <span>In use</span>
                    <strong>{data.equipmentInUse}</strong>
                  </li>
                  <li>
                    <span className="legend-dot fleet-seg--MAINTENANCE" aria-hidden="true" />
                    <span>Maintenance</span>
                    <strong>{data.equipmentMaintenance}</strong>
                  </li>
                </ul>
              </div>
            </section>

            <section className="card">
              <div className="card-head">
                <h2 className="card-title">Reservations by status</h2>
                <Link to="/admin/reservations" className="card-link">
                  See all
                </Link>
              </div>
              <div className="card-body">
                <ul className="legend">
                  {Object.entries(data.reservationsByStatus).map(([status, count]) => (
                    <li key={status}>
                      <span>{STATUS_LABEL[status] ?? status}</span>
                      <strong>{count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        </>
      )}
    </>
  );
}
