// student/applications.js
// ============================================================
// student/applications.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/applications.html')) return;
  const user = guardRole('student');

  const apps = AppData.getApplications().filter(a => a.studentId === user.id);
  const jobs = AppData.getJobs();
  const tbody = document.querySelector('tbody');
  if (!tbody) return;

  function badgeColor(status) {
    const colors = {
      Applied: 'blue',
      Shortlisted: 'green',
      'Under Review': 'yellow',
      Placed: 'green',
      Rejected: 'red',
    };
    return colors[status] || 'blue';
  }

  if (apps.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:#888;">You have not applied to any jobs yet. <a href="jobs.html">Browse jobs</a></td></tr>';
    return;
  }

  tbody.innerHTML = apps.map(app => {
    const job = jobs.find(j => j.id === app.jobId);
    if (!job) return '';
    return `
      <tr>
        <td><a href="job-details.html?id=${job.id}">${job.title}</a></td>
        <td>${job.company}</td>
        <td>${app.appliedOn}</td>
        <td><span class="badge ${badgeColor(app.status)}">${app.status}</span></td>
      </tr>`;
  }).join('');
});

// student/dashboard.js
// ============================================================
// student/dashboard.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/dashboard.html')) return;
  const user = guardRole('student');

  // ── Welcome heading ────────────────────────────────────────
  const heading = document.querySelector('.page-head h1');
  if (heading) heading.textContent = `Welcome, ${user.name}`;

  // ── Load data ──────────────────────────────────────────────
  const student = AppData.getStudents().find(s => s.id === user.id) || {};
  const allJobs = AppData.getJobs().filter(j => j.status === 'approved');
  const allApps = AppData.getApplications().filter(a => a.studentId === user.id);
  const allInterviews = AppData.getInterviews().filter(
    i => i.studentId === user.id && i.status === 'Upcoming'
  );

  // Eligible jobs
  const eligibleJobs = allJobs.filter(j =>
    j.branches.includes(student.branch) && student.cgpa >= j.minCGPA
  );

  // Already applied IDs
  const appliedJobIds = allApps.map(a => a.jobId);

  // Open (not applied) eligible jobs
  const openJobs = eligibleJobs.filter(j => !appliedJobIds.includes(j.id));

  // ── Stats ──────────────────────────────────────────────────
  const statNums = document.querySelectorAll('.grid.c4 .stat .num');
  if (statNums[0]) statNums[0].textContent = openJobs.length;
  if (statNums[1]) statNums[1].textContent = allApps.length;
  if (statNums[2]) statNums[2].textContent = allInterviews.length;
  if (statNums[3]) {
    statNums[3].textContent = allInterviews.length;
  } // notifications ≈ interviews

  // ── Notifications ──────────────────────────────────────────
  const notifList = document.querySelector('.card ul.clean');
  if (notifList) {
    const items = [];

    allInterviews.forEach(iv => {
      items.push(
        `<li>${iv.company} scheduled your <strong>${iv.type}</strong> interview on ${iv.date} at ${iv.time}.</li>`
      );
    });

    allApps.forEach(app => {
      const job = allJobs.find(j => j.id === app.jobId);
      if (job) {
        items.push(
          `<li>Your application to <strong>${job.company}</strong> for <em>${job.title}</em> is <strong>${app.status}</strong>.</li>`
        );
      }
    });

    if (items.length === 0) {
      items.push('<li>No new notifications.</li>');
    }
    notifList.innerHTML = items.join('');
  }

  // ── Profile completion bar ──────────────────────────────────
  const barSpan = document.querySelector('.bar span');
  if (barSpan) {
    const fields = ['name', 'email', 'phone', 'branch', 'cgpa', 'skills', 'resume'];
    const filled = fields.filter(
      f => student[f] && String(student[f]).trim() !== ''
    ).length;
    const pct = Math.round((filled / fields.length) * 100);
    barSpan.style.width = pct + '%';
    const barText = document.querySelector('.bar + p');
    if (barText) {
      barText.innerHTML = `${pct}% complete. <a href="profile.html">Complete your profile</a> to improve visibility.`;
    }
  }

  // ── Placement status badge ──────────────────────────────────
  const statusBadge = document.querySelector('.badge.yellow, .badge.green');
  if (statusBadge) {
    const placed = allApps.some(a => a.status === 'Placed');
    statusBadge.className = `badge ${placed ? 'green' : 'yellow'}`;
    statusBadge.textContent = placed ? 'Placed' : 'In Process';
    const statusP = statusBadge.closest('p');
    if (statusP) {
      statusP.innerHTML =
        statusBadge.outerHTML +
        ' ' +
        (placed
          ? 'Congratulations! You have been placed.'
          : 'You have not been placed yet.');
    }
  }
});

// student/interviews.js
// ============================================================
// student/interviews.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/interviews.html')) return;
  const user = guardRole('student');

  const interviews = AppData.getInterviews().filter(i => i.studentId === user.id);
  const content = document.querySelector('.content');
  if (!content) return;

  function statusBadge(status) {
    const c = { Upcoming: 'yellow', Completed: 'green', Cancelled: 'red' }[status] || 'blue';
    return `<span class="badge ${c}">${status}</span>`;
  }

  // Build table content
  const tbody = document.querySelector('tbody');
  if (!tbody) return;

  if (interviews.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888;">No interviews scheduled yet.</td></tr>';
    return;
  }

  tbody.innerHTML = interviews.map(iv => `
    <tr>
      <td>${iv.company}</td>
      <td>${iv.role}</td>
      <td>${iv.type}</td>
      <td>${iv.date} at ${iv.time}</td>
      <td>${iv.venue}</td>
      <td>${statusBadge(iv.status)}</td>
    </tr>`).join('');
});

// student/job-details.js
// ============================================================
// student/job-details.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/job-details.html')) return;
  const user = guardRole('student');
  const student = AppData.getStudents().find(s => s.id === user.id) || {};

  // Get job ID from URL: job-details.html?id=1
  const params = new URLSearchParams(window.location.search);
  const jobId = parseInt(params.get('id'));
  const job = AppData.getJobs().find(j => j.id === jobId);

  const content = document.querySelector('.content');
  if (!content) return;

  if (!job) {
    content.innerHTML = '<p>Job not found. <a href="jobs.html">Back to jobs</a></p>';
    return;
  }

  const apps = AppData.getApplications();
  const existing = apps.find(a => a.studentId === user.id && a.jobId === job.id);
  const eligible = job.branches.includes(student.branch) && student.cgpa >= job.minCGPA;

  let applySection = '';
  if (existing) {
    const colorMap = {
      Applied: 'blue',
      Shortlisted: 'green',
      'Under Review': 'yellow',
      Placed: 'green',
      Rejected: 'red',
    };
    applySection = `<p>Your status: <span class="badge ${colorMap[existing.status] || 'blue'}">${existing.status}</span></p>`;
  } else if (eligible) {
    applySection = `<button class="btn" id="applyBtn">Apply for this job</button>`;
  } else {
    applySection = `<p><span class="badge red">Not eligible</span> — Your branch or CGPA does not meet the requirement.</p>`;
  }

  content.innerHTML = `
    <div class="page-head">
      <h1>${job.title}</h1>
      <a class="btn light" href="jobs.html">← Back to jobs</a>
    </div>
    <div class="card">
      <dl class="info">
        <dt>Company</dt>    <dd>${job.company}</dd>
        <dt>Location</dt>   <dd>${job.location}</dd>
        <dt>Package</dt>    <dd>${job.package} LPA</dd>
        <dt>Job type</dt>   <dd>${job.type}</dd>
        <dt>Min. CGPA</dt>  <dd>${job.minCGPA}</dd>
        <dt>Branches</dt>   <dd>${job.branches.join(', ')}</dd>
        <dt>Skills</dt>     <dd>${job.skills}</dd>
        <dt>Last date</dt>  <dd>${job.lastDate}</dd>
      </dl>
      <h3 style="margin-top:16px">Job description</h3>
      <p>${job.description}</p>
      <div style="margin-top:16px">${applySection}</div>
    </div>`;

  // Apply button handler
  const btn = document.getElementById('applyBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      AppData.addApplication({
        studentId: user.id,
        jobId: job.id,
        status: 'Applied',
        appliedOn: new Date().toISOString().slice(0, 10),
      });
      showToast(`Applied to ${job.title} successfully!`);
      btn.disabled = true;
      btn.textContent = 'Applied ✓';
    });
  }
});


document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/jobs.html')) return;
  const user = guardRole('student');
  const student = AppData.getStudents().find(s => s.id === user.id) || {};

  function badgeColor(status) {
    return {
      Applied: 'blue',
      Shortlisted: 'green',
      'Under Review': 'yellow',
      Placed: 'green',
      Rejected: 'red',
    }[status] || 'blue';
  }

  // ── Render job rows ──
  function renderJobs(jobs) {
    const tbody = document.querySelector('tbody');
    const allApps = AppData.getApplications().filter(a => a.studentId === user.id);
    const appliedMap = {};
    allApps.forEach(a => { appliedMap[a.jobId] = a.status; });

    if (!tbody) return;

    if (jobs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#888;">No jobs match your search.</td></tr>';
      return;
    }

    tbody.innerHTML = jobs.map(job => {
      const isApplied = appliedMap.hasOwnProperty(job.id);
      const eligible = job.branches.includes(student.branch) && student.cgpa >= job.minCGPA;
      const actionBtn = isApplied
        ? `<span class="badge ${badgeColor(appliedMap[job.id])}">${appliedMap[job.id]}</span>`
        : eligible
          ? `<button class="btn small apply-btn" data-id="${job.id}">Apply</button>`
          : `<span class="badge red" title="Branch or CGPA not eligible">Not eligible</span>`;

      return `
        <tr>
          <td><a href="job-details.html?id=${job.id}">${job.title}</a></td>
          <td>${job.company}</td>
          <td>${job.package} LPA</td>
          <td>${job.branches.join(', ')}</td>
          <td>${job.minCGPA}</td>
          <td>${job.lastDate}</td>
          <td>${actionBtn}</td>
        </tr>`;
    }).join('');

    // ── Apply button listeners
    document.querySelectorAll('.apply-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const jobId = parseInt(btn.dataset.id);
        const job = AppData.getJobs().find(j => j.id === jobId);
        if (!job) return;

        AppData.addApplication({
          studentId: user.id,
          jobId,
          status: 'Applied',
          appliedOn: new Date().toISOString().slice(0, 10),
        });

        showToast(`Applied to ${job.title} at ${job.company}!`);
        renderJobs(getFiltered()); // refresh
      });
    });
  }

  // ── Filter logic
  function getFiltered() {
    const q = (document.getElementById('q')?.value || '').toLowerCase();
    const branch = document.getElementById('branch')?.value || '';
    const pkg = parseFloat(document.getElementById('pkg')?.value) || 0;

    return AppData.getJobs()
      .filter(j => j.status === 'approved')
      .filter(j => !q || j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q))
      .filter(j => !branch || branch === 'All branches' || j.branches.includes(branch))
      .filter(j => !pkg || j.package >= pkg);
  }

  // ── Initial render
  renderJobs(getFiltered());

  // ── Live search
  document.getElementById('q')?.addEventListener('input', () => renderJobs(getFiltered()));

  // ── Filter form submit 
  const filterForm = document.querySelector('form.filter-bar');
  if (filterForm) {
    filterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      renderJobs(getFiltered());
    });
  }

  // ── Package select change 
  document.getElementById('pkg')?.addEventListener('change', () => renderJobs(getFiltered()));
  document.getElementById('branch')?.addEventListener('change', () => renderJobs(getFiltered()));
});

// student/profile.js
document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/profile.html')) return;
  const user = guardRole('student');
  const student = AppData.getStudents().find(s => s.id === user.id);
  if (!student) return;

  const fields = [
    'name',
    'email',
    'phone',
    'dob',
    'roll',
    'cgpa',
    'backlogs',
    'skills',
  ];
  fields.forEach(f => {
    const el = document.getElementById(f);
    if (el && student[f] !== undefined) el.value = student[f];
  });

  const branchSel = document.getElementById('branch');
  if (branchSel) {
    [...branchSel.options].forEach(opt => {
      if (opt.value === student.branch || opt.text === student.branch) opt.selected = true;
    });
  }

  const resumeNote = document.querySelector('p[style*="font-size:14px"]');
  if (resumeNote && student.resume) resumeNote.textContent = `Current resume: ${student.resume}`;

  const cgpaEl = document.getElementById('cgpa');
  if (cgpaEl) {
    cgpaEl.min = '0';
    cgpaEl.max = '10';
    cgpaEl.step = '0.01';
  }

  const form = document.querySelector('form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const updatedStudent = { ...student };

      fields.forEach(f => {
        const el = document.getElementById(f);
        if (el) updatedStudent[f] = f === 'cgpa' || f === 'backlogs' ? parseFloat(el.value) : el.value;
      });

      if (branchSel) updatedStudent.branch = branchSel.value;

      const resumeInput = document.getElementById('resume');
      if (resumeInput && resumeInput.files.length > 0) {
        updatedStudent.resume = resumeInput.files[0].name;
        if (resumeNote) resumeNote.textContent = `Current resume: ${updatedStudent.resume}`;
      }

      if (updatedStudent.cgpa < 0 || updatedStudent.cgpa > 10) {
        showToast('CGPA must be between 0 and 10.', 'error');
        return;
      }

      const accountConflict = AppData.getAccounts().some(account =>
        account.role === 'student' && account.id !== user.id &&
        (account.email.toLocaleLowerCase() === updatedStudent.email.toLocaleLowerCase() ||
          account.name.toLocaleLowerCase() === updatedStudent.name.toLocaleLowerCase())
      );
      if (accountConflict) {
        showToast('That student name or email is already in use.', 'error');
        return;
      }

      AppData.updateStudent(updatedStudent);
      const account = AppData.getAccounts().find(item =>
        item.role === 'student' && item.id === user.id
      );
      if (account) {
        AppData.updateAccount({
          ...account,
          name: updatedStudent.name,
          email: updatedStudent.email,
        });
      }

      // Also update session name if name changed
      AppData.setCurrentUser({
        ...user,
        name: updatedStudent.name,
        email: updatedStudent.email,
      });
      const signedIn = document.querySelector('.sidebar .signed-in');
      if (signedIn) signedIn.textContent = `Signed in as ${updatedStudent.name}`;

      showToast('Profile saved successfully!');
    });
  }
});

// student/resources.js
// ============================================================
// student/resources.js — Career resources page
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/resources.html')) return;
  guardRole('student');
  // Resources page is mostly static; JS only shows a toast on link click
  document.querySelectorAll('.card a').forEach(a => {
    a.addEventListener('click', () => {
      showToast('Resource opened!', 'info');
    });
  });
});
