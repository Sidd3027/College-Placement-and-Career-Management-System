document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/applications.html')) return;
  guardRole('admin');

  const colorMap = {
    Applied: 'blue',
    Shortlisted: 'green',
    'Under Review': 'yellow',
    Placed: 'green',
    Rejected: 'red',
  };

  function render(list) {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#888;">No applications found.</td></tr>';
      return;
    }

    const students = AppData.getStudents();
    const jobs = AppData.getJobs();

    tbody.innerHTML = list.map(app => {
      const stu = students.find(s => s.id === app.studentId);
      const job = jobs.find(j => j.id === app.jobId);
      if (!stu || !job) return '';
      return `
        <tr>
          <td>${stu.name}</td>
          <td>${job.title}</td>
          <td>${job.company}</td>
          <td>${app.appliedOn}</td>
          <td><span class="badge ${colorMap[app.status] || 'blue'}">${app.status}</span></td>
        </tr>`;
    }).join('');
  }

  function getFiltered() {
    const q = (document.getElementById('q')?.value || '').toLowerCase();
    const status = document.getElementById('status')?.value || '';
    const apps = AppData.getApplications();
    const stus = AppData.getStudents();
    const jobs = AppData.getJobs();

    return apps.filter(app => {
      const stu = stus.find(s => s.id === app.studentId);
      const job = jobs.find(j => j.id === app.jobId);
      const matchQ =
        !q ||
        (stu && stu.name.toLowerCase().includes(q)) ||
        (job && job.title.toLowerCase().includes(q));
      const matchStatus = !status || status === 'All' || app.status === status;
      return matchQ && matchStatus;
    });
  }

  render(getFiltered());

  const filterForm = document.querySelector('form.filter-bar');
  if (filterForm) {
    filterForm.addEventListener('submit', e => {
      e.preventDefault();
      render(getFiltered());
    });
  }
  document.getElementById('q')?.addEventListener('input', () => render(getFiltered()));
  document.getElementById('status')?.addEventListener('change', () => render(getFiltered()));
});


document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/companies.html')) return;
  guardRole('admin');

  function render(list) {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#888;">No companies found.</td></tr>';
      return;
    }

    const statusColor = {
      approved: 'green',
      pending: 'yellow',
      rejected: 'red',
    };

    tbody.innerHTML = list.map(c => {
      const jobCount = AppData.getJobs().filter(j => j.companyId === c.id).length;
      const actionBtns = c.status === 'pending'
        ? `<button class="btn small approve-co" data-id="${c.id}">Approve</button>
           <button class="btn small red reject-co" data-id="${c.id}" style="margin-left:4px">Reject</button>`
        : `<span class="badge ${statusColor[c.status]}">${c.status}</span>`;

      return `
        <tr>
          <td>${c.name}</td>
          <td>${c.sector}</td>
          <td>${c.location}</td>
          <td>${jobCount}</td>
          <td>${actionBtns}</td>
        </tr>`;
    }).join('');

    document.querySelectorAll('.approve-co').forEach(btn => {
      btn.addEventListener('click', () => {
        const co = AppData.getCompanies().find(x => x.id === parseInt(btn.dataset.id));
        if (co) {
          AppData.updateCompany({ ...co, status: 'approved' });
          showToast(`${co.name} approved!`);
          render(getFiltered());
        }
      });
    });

    document.querySelectorAll('.reject-co').forEach(btn => {
      btn.addEventListener('click', () => {
        const co = AppData.getCompanies().find(x => x.id === parseInt(btn.dataset.id));
        if (co) {
          AppData.updateCompany({ ...co, status: 'rejected' });
          showToast(`${co.name} rejected.`, 'warning');
          render(getFiltered());
        }
      });
    });
  }

  function getFiltered() {
    const q = (document.getElementById('q')?.value || '').toLowerCase();
    return AppData.getCompanies().filter(c =>
      !q || c.name.toLowerCase().includes(q) || c.sector.toLowerCase().includes(q)
    );
  }

  render(getFiltered());

  const filterForm = document.querySelector('form.filter-bar');
  if (filterForm) {
    filterForm.addEventListener('submit', e => {
      e.preventDefault();
      render(getFiltered());
    });
  }
  document.getElementById('q')?.addEventListener('input', () => render(getFiltered()));
});


document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/dashboard.html')) return;
  const user = guardRole('admin');
  const heading = document.querySelector('.page-head h1');
  if (heading) heading.textContent = `Welcome, ${user.name}`;

  const students = AppData.getStudents();
  const companies = AppData.getCompanies();
  const jobs = AppData.getJobs();
  const apps = AppData.getApplications();
  const placed = apps.filter(a => a.status === 'Placed');

  const statNums = document.querySelectorAll('.grid.c4 .stat .num');
  if (statNums[0]) statNums[0].textContent = students.length;
  if (statNums[1]) statNums[1].textContent = companies.filter(c => c.status === 'approved').length;
  if (statNums[2]) statNums[2].textContent = jobs.length;
  if (statNums[3]) statNums[3].textContent = placed.length;

  const pendingTbody = document.querySelectorAll('tbody')[0];
  if (pendingTbody) {
    const pendingItems = [
      ...companies.filter(c => c.status === 'pending').map(c => ({ type: 'Company', name: c.name, link: 'companies.html' })),
      ...jobs.filter(j => j.status === 'pending').map(j => ({ type: 'Job', name: `${j.title}, ${j.company}`, link: 'jobs.html' })),
      ...students.filter(s => s.status === 'pending').map(s => ({ type: 'Student', name: s.name, link: 'students.html' })),
    ];

    pendingTbody.innerHTML = pendingItems.length
      ? pendingItems.map(item => `
          <tr>
            <td>${item.type}</td>
            <td>${item.name}</td>
            <td><a class="btn small" href="${item.link}">Review</a></td>
          </tr>`).join('')
      : '<tr><td colspan="3" style="text-align:center;color:#888;">No pending approvals.</td></tr>';
  }

  const placedTbody = document.querySelectorAll('tbody')[1];
  if (placedTbody) {
    const stdList = AppData.getStudents();
    const jobList = AppData.getJobs();

    placedTbody.innerHTML = placed.slice(-5).reverse().map(app => {
      const stu = stdList.find(s => s.id === app.studentId);
      const job = jobList.find(j => j.id === app.jobId);
      if (!stu || !job) return '';
      return `<tr><td>${stu.name}</td><td>${job.company}</td><td>${job.package} LPA</td></tr>`;
    }).join('') || '<tr><td colspan="3" style="text-align:center;color:#888;">No placements yet.</td></tr>';
  }
});

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/jobs.html')) return;
  guardRole('admin');

  function render(list) {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888;">No jobs found.</td></tr>';
      return;
    }

    const statusColor = {
      approved: 'green',
      pending: 'yellow',
      rejected: 'red',
    };

    tbody.innerHTML = list.map(j => {
      const appCount = AppData.getApplications().filter(a => a.jobId === j.id).length;
      const actionBtns = j.status === 'pending'
        ? `<button class="btn small approve-job" data-id="${j.id}">Approve</button>
           <button class="btn small red reject-job" data-id="${j.id}" style="margin-left:4px">Reject</button>`
        : `<span class="badge ${statusColor[j.status]}">${j.status}</span>
           <button class="btn small red delete-job" data-id="${j.id}" style="margin-left:4px">Delete</button>`;

      return `
        <tr>
          <td>${j.title}</td>
          <td>${j.company}</td>
          <td>${j.package} LPA</td>
          <td>${j.lastDate}</td>
          <td>${appCount}</td>
          <td>${actionBtns}</td>
        </tr>`;
    }).join('');

    document.querySelectorAll('.approve-job').forEach(btn => {
      btn.addEventListener('click', () => {
        const job = AppData.getJobs().find(x => x.id === parseInt(btn.dataset.id));
        if (job) {
          AppData.updateJob({ ...job, status: 'approved' });
          showToast('Job approved!');
          render(getFiltered());
        }
      });
    });

    document.querySelectorAll('.reject-job').forEach(btn => {
      btn.addEventListener('click', () => {
        const job = AppData.getJobs().find(x => x.id === parseInt(btn.dataset.id));
        if (job) {
          AppData.updateJob({ ...job, status: 'rejected' });
          showToast('Job rejected.', 'warning');
          render(getFiltered());
        }
      });
    });

    document.querySelectorAll('.delete-job').forEach(btn => {
      btn.addEventListener('click', () => {
        const jobId = parseInt(btn.dataset.id);
        const job = AppData.getJobs().find(j => j.id === jobId);
        showModal({
          title: 'Delete Job Permanently',
          bodyHtml: `<p>Are you sure you want to permanently delete <strong>${job ? job.title : 'this job'}</strong>?</p>`,
          confirmText: 'Delete Job',
          confirmClass: 'btn danger',
          showCancel: true,
          onConfirm: () => {
            AppData.deleteJob(jobId);
            closeModal();
            showToast('Job deleted.', 'warning');
            render(getFiltered());
          },
        });
      });
    });
  }

  function getFiltered() {
    const q = (document.getElementById('q')?.value || '').toLowerCase();
    const status = document.getElementById('status')?.value || '';
    return AppData.getJobs().filter(j =>
      (!q || j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q)) &&
      (!status || status === 'All' || j.status === status.toLowerCase())
    );
  }

  render(getFiltered());

  const filterForm = document.querySelector('form.filter-bar');
  if (filterForm) {
    filterForm.addEventListener('submit', e => {
      e.preventDefault();
      render(getFiltered());
    });
  }
  document.getElementById('q')?.addEventListener('input', () => render(getFiltered()));
  document.getElementById('status')?.addEventListener('change', () => render(getFiltered()));
});

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/placements.html')) return;
  guardRole('admin');

  function render(list) {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#888;">No placements recorded yet.</td></tr>';
      return;
    }

    const students = AppData.getStudents();
    const jobs = AppData.getJobs();

    tbody.innerHTML = list.map(app => {
      const stu = students.find(s => s.id === app.studentId);
      const job = jobs.find(j => j.id === app.jobId);
      if (!stu || !job) return '';
      return `
        <tr>
          <td>${stu.name}</td>
          <td>${stu.branch}</td>
          <td>${job.company}</td>
          <td>${job.title}</td>
          <td>${job.package} LPA</td>
        </tr>`;
    }).join('');
  }

  function getFiltered() {
    const q = (document.getElementById('q')?.value || '').toLowerCase();
    const branch = document.getElementById('branch')?.value || '';
    const stus = AppData.getStudents();
    const jobs = AppData.getJobs();

    return AppData.getApplications()
      .filter(a => a.status === 'Placed')
      .filter(a => {
        const stu = stus.find(s => s.id === a.studentId);
        const job = jobs.find(j => j.id === a.jobId);
        const matchQ =
          !q ||
          (stu && stu.name.toLowerCase().includes(q)) ||
          (job && job.company.toLowerCase().includes(q));
        const matchBranch = !branch || branch === 'All branches' || (stu && stu.branch === branch);
        return matchQ && matchBranch;
      });
  }

  render(getFiltered());

  const filterForm = document.querySelector('form.filter-bar');
  if (filterForm) {
    filterForm.addEventListener('submit', e => {
      e.preventDefault();
      render(getFiltered());
    });
  }
  document.getElementById('q')?.addEventListener('input', () => render(getFiltered()));
  document.getElementById('branch')?.addEventListener('change', () => render(getFiltered()));
});

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/reports.html')) return;
  guardRole('admin');

  const students = AppData.getStudents();
  const apps = AppData.getApplications();
  const jobs = AppData.getJobs();
  const placed = apps.filter(a => a.status === 'Placed');

  const statNums = document.querySelectorAll('.grid.c4 .stat .num');
  const rate = students.length
    ? Math.round((placed.length / students.length) * 100)
    : 0;
  const pkgs = placed.map(a => {
    const j = jobs.find(x => x.id === a.jobId);
    return j ? j.package : 0;
  });
  const avgPkg = pkgs.length
    ? (pkgs.reduce((a, b) => a + b, 0) / pkgs.length).toFixed(1)
    : 0;
  const maxPkg = pkgs.length ? Math.max(...pkgs) : 0;

  if (statNums[0]) statNums[0].textContent = rate + '%';
  if (statNums[1]) statNums[1].textContent = avgPkg + ' LPA';
  if (statNums[2]) statNums[2].textContent = maxPkg + ' LPA';
  if (statNums[3]) statNums[3].textContent = AppData.getCompanies().filter(c => c.status === 'approved').length;

  // ── Placement by branch bars ───────────────────────────────
  const branches = [
    'Computer Science',
    'Information Technology',
    'Electronics',
    'Electrical',
    'Mechanical',
    'Civil',
  ];
  const barRows = document.querySelectorAll('.bar-row');

  branches.forEach((br, i) => {
    const brStudents = students.filter(s => s.branch === br);
    const brPlaced = brStudents.filter(s =>
      placed.some(p => p.studentId === s.id)
    );
    const pct = brStudents.length
      ? Math.round((brPlaced.length / brStudents.length) * 100)
      : 0;

    if (barRows[i]) {
      const bar = barRows[i].querySelector('.bar span');
      const pctSpan = barRows[i].querySelectorAll('span');
      if (bar) bar.style.width = pct + '%';
      // last span has the percentage text
      const lastSpan = barRows[i].querySelector('span:last-child');
      if (lastSpan && lastSpan !== bar) lastSpan.textContent = pct + '%';
    }
  });

  // ── Top recruiters table ──────────────────────────────────
  const tbody = document.querySelector('tbody');
  if (tbody) {
    const compHires = {};
    placed.forEach(a => {
      const job = jobs.find(j => j.id === a.jobId);
      if (job) compHires[job.company] = (compHires[job.company] || 0) + 1;
    });

    const sorted = Object.entries(compHires).sort((a, b) => b[1] - a[1]);
    tbody.innerHTML = sorted.length
      ? sorted.map(([name, count]) => `<tr><td>${name}</td><td>${count}</td></tr>`).join('')
      : '<tr><td colspan="2" style="text-align:center;color:#888;">No placements yet.</td></tr>';
  }
});

// admin/students.js
// ============================================================
// admin/students.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/students.html')) return;
  guardRole('admin');

  function placementStatus(studentId) {
    const apps = AppData.getApplications().filter(a => a.studentId === studentId);
    if (apps.some(a => a.status === 'Placed')) {
      return { label: 'Placed', color: 'green' };
    }
    if (apps.some(a => a.status === 'Shortlisted')) {
      return { label: 'Shortlisted', color: 'blue' };
    }
    return { label: 'Unplaced', color: 'yellow' };
  }

  function render(list) {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888;">No students found.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(s => {
      const ps = placementStatus(s.id);
      const statusBadge = s.status === 'pending'
        ? `<span class="badge yellow">Pending</span>`
        : `<span class="badge ${ps.color}">${ps.label}</span>`;

      const actionBtns = s.status === 'pending'
        ? `<button class="btn small approve-student" data-id="${s.id}">Approve</button>
           <button class="btn small red reject-student" data-id="${s.id}" style="margin-left:4px">Reject</button>`
        : `<button class="btn small light view-student" data-id="${s.id}">View</button>`;

      return `
        <tr>
          <td>${s.roll}</td>
          <td>${s.name}</td>
          <td>${s.branch}</td>
          <td>${s.cgpa}</td>
          <td>${statusBadge}</td>
          <td>${actionBtns}</td>
        </tr>`;
    }).join('');

    // Approve
    document.querySelectorAll('.approve-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = AppData.getStudents().find(
          x => x.id === parseInt(btn.dataset.id)
        );
        if (s) {
          AppData.updateStudent({ ...s, status: 'active' });
          showToast(`${s.name} approved!`);
          render(getFiltered());
        }
      });
    });

    // Reject / Remove
    document.querySelectorAll('.reject-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = AppData.getStudents().find(
          x => x.id === parseInt(btn.dataset.id)
        );
        if (!s) return;
        showModal({
          title: 'Reject Student Registration',
          bodyHtml: `<p>Are you sure you want to reject <strong>${s.name}</strong> (${s.roll})?</p>`,
          confirmText: 'Reject Student',
          confirmClass: 'btn danger',
          showCancel: true,
          onConfirm: () => {
            AppData.updateStudent({ ...s, status: 'rejected' });
            closeModal();
            showToast(`${s.name} rejected.`, 'warning');
            render(getFiltered());
          },
        });
      });
    });

    // View in modal
    document.querySelectorAll('.view-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = AppData.getStudents().find(
          x => x.id === parseInt(btn.dataset.id)
        );
        if (!s) return;
        showModal({
          title: s.name,
          bodyHtml: `
            <dl class="info">
              <dt>Roll Number</dt><dd>${s.roll}</dd>
              <dt>Branch</dt><dd>${s.branch}</dd>
              <dt>CGPA</dt><dd>${s.cgpa}</dd>
              <dt>Active Backlogs</dt><dd>${s.backlogs ?? 0}</dd>
              <dt>Email</dt><dd>${s.email}</dd>
              <dt>Phone</dt><dd>${s.phone || '—'}</dd>
              <dt>Skills</dt><dd>${s.skills || 'Not specified'}</dd>
              <dt>Resume</dt><dd>${s.resume || 'Not uploaded'}</dd>
            </dl>
          `,
          confirmText: 'Close',
        });
      });
    });
  }

  function getFiltered() {
    const q = (document.getElementById('q')?.value || '').toLowerCase();
    const branch = document.getElementById('branch')?.value || '';
    const status = document.getElementById('status')?.value || '';

    return AppData.getStudents().filter(s => {
      const matchQ =
        !q || s.name.toLowerCase().includes(q) || s.roll.toLowerCase().includes(q);
      const matchBranch = !branch || branch === 'All branches' || s.branch === branch;
      const apps = AppData.getApplications().filter(a => a.studentId === s.id);
      const isPlaced = apps.some(a => a.status === 'Placed');
      const matchStatus =
        !status ||
        status === 'All' ||
        (status === 'Placed' && isPlaced) ||
        (status === 'Unplaced' && !isPlaced);
      return matchQ && matchBranch && matchStatus;
    });
  }

  render(getFiltered());

  const filterForm = document.querySelector('form.filter-bar');
  if (filterForm) {
    filterForm.addEventListener('submit', e => {
      e.preventDefault();
      render(getFiltered());
    });
  }
  document
    .getElementById('q')
    ?.addEventListener('input', () => render(getFiltered()));
  document
    .getElementById('branch')
    ?.addEventListener('change', () => render(getFiltered()));
  document
    .getElementById('status')
    ?.addEventListener('change', () => render(getFiltered()));
});
