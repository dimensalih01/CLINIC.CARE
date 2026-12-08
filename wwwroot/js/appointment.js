(function () {
    'use strict';

    const STORAGE_KEY = 'clinic_appointments_v1';
    const API_URL = '/api/visits';
    const DOCTORS_URL = '/api/doctors';

    const form = document.getElementById('bookingForm');
    const patientNameInput = document.getElementById('patientName');
    const phoneNumberInput = document.getElementById('phoneNumber');
    const appointmentDateInput = document.getElementById('appointmentDate');
    const appointmentTimeInput = document.getElementById('appointmentTime');
    const notesInput = document.getElementById('notes');
    const doctorSelect = document.getElementById('doctorId');

    const savedPillWrapper = document.getElementById('savedPillWrapper');
    const savedCountBadge = document.getElementById('savedCountBadge');
    const openSavedBtn = document.getElementById('openSavedBtn');

    const confirmationModal = document.getElementById('confirmationModal');
    const confirmRefId = document.getElementById('confirmRefId');
    const confirmName = document.getElementById('confirmName');
    const confirmPhone = document.getElementById('confirmPhone');
    const confirmDate = document.getElementById('confirmDate');
    const confirmTime = document.getElementById('confirmTime');
    const confirmNotesRow = document.getElementById('confirmNotesRow');
    const confirmNotes = document.getElementById('confirmNotes');
    const bookAnotherBtn = document.getElementById('bookAnotherBtn');
    const viewFromConfirmBtn = document.getElementById('viewFromConfirmBtn');

    const savedModal = document.getElementById('savedModal');
    const closeSavedModalBtn = document.getElementById('closeSavedModalBtn');
    const savedListContainer = document.getElementById('savedListContainer');

    let pendingDeleteId = null;

    const today = new Date();

    const localToday = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split('T')[0];

    appointmentDateInput.min = localToday;

    const doctorInfo = document.getElementById('doctorInfo');
    let doctorsById = {};

    function showDoctorInfo() {
        if (!doctorInfo) return;

        const doctor = doctorsById[doctorSelect.value];

        if (!doctor) {
            doctorInfo.classList.add('hidden');
            doctorInfo.textContent = '';
            return;
        }

        const parts = [doctor.specialty, doctor.description, doctor.phoneNumber]
            .filter(Boolean);

        doctorInfo.textContent = parts.join(' \u00B7 ');
        doctorInfo.classList.toggle('hidden', parts.length === 0);
    }

    doctorSelect.addEventListener('change', showDoctorInfo);

    async function loadDoctors() {
        doctorSelect.innerHTML = '<option value="">Loading doctors...</option>';

        try {
            const response = await fetch(DOCTORS_URL);

            if (!response.ok) {
                throw new Error('Could not load doctors.');
            }

            const doctors = await response.json();

            doctorSelect.innerHTML = '<option value="">Select a doctor</option>';

            const availableDoctors = doctors.filter(
                doctor => doctor.isAvailable !== false
            );

            if (availableDoctors.length === 0) {
                doctorSelect.innerHTML = '<option value="">No doctors available</option>';
                return;
            }

            doctorsById = {};

            availableDoctors.forEach(doctor => {
                doctorsById[doctor.id] = doctor;

                const option = document.createElement('option');

                option.value = doctor.id;
                option.textContent = `${doctor.fullName} - ${doctor.specialty}`;

                doctorSelect.appendChild(option);
            });

        } catch (error) {
            console.error('Doctor loading error:', error);
            doctorSelect.innerHTML = '<option value="">Could not load doctors</option>';
        }
    }

    function getAppointments() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];

            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.error('Failed to read appointments:', error);
            return [];
        }
    }

    function saveAppointments(list) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        } catch (error) {
            console.error('Failed to save appointments:', error);
        }
    }

    function generateRefId() {
        return `CLN-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    function formatTime(timeStr) {
        if (!timeStr || !timeStr.includes(':')) {
            return timeStr || '';
        }

        const [hourStr, minuteStr] = timeStr.split(':');
        let hour = parseInt(hourStr, 10);

        const ampm = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12 || 12;

        return `${hour}:${minuteStr} ${ampm}`;
    }

    function setFieldError(inputEl, message) {
        const errEl = document.getElementById(`err-${inputEl.id}`);

        if (!errEl) return;

        if (message) {
            errEl.textContent = message;
            errEl.classList.remove('hidden');

            inputEl.classList.add(
                'border-rose-500/80',
                'ring-1',
                'ring-rose-400/50'
            );
        } else {
            errEl.textContent = '';
            errEl.classList.add('hidden');

            inputEl.classList.remove(
                'border-rose-500/80',
                'ring-1',
                'ring-rose-400/50'
            );
        }
    }

    function syncPickerStyle(inputEl) {
        if (inputEl.value) {
            inputEl.classList.remove('empty-picker');
        } else {
            inputEl.classList.add('empty-picker');
        }
    }

    function updateSavedPill() {
        const list = getAppointments();

        if (list.length > 0) {
            savedCountBadge.textContent = list.length;
            savedPillWrapper.classList.remove('hidden');
        } else {
            savedPillWrapper.classList.add('hidden');
        }
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = String(str ?? '');
        return div.innerHTML;
    }

    function renderSavedList() {
        const list = getAppointments();

        savedListContainer.innerHTML = '';

        if (list.length === 0) {
            savedListContainer.innerHTML = `
                <div class="py-10 text-center">
                    <p class="text-[14px] font-medium text-slateClinic/70">
                        No appointments booked yet.
                    </p>
                    <p dir="rtl" class="text-[13.5px] font-ku text-slateClinic/60 mt-1">
                        چ سەردانەک نەهاتیە تۆمارکرن.
                    </p>
                </div>
            `;
            return;
        }

        list.forEach(item => {
            const isConfirming = pendingDeleteId === item.id;
            const card = document.createElement('div');

            card.className =
                'rounded-2xl bg-white/70 border border-white/90 p-3.5 shadow-[0_4px_14px_rgba(15,45,60,0.06)]';

            card.innerHTML = `
                <div class="flex flex-col xs:flex-row xs:items-start justify-between gap-2">
                    <div class="min-w-0">
                        <span class="inline-block px-2 py-0.5 rounded-md bg-teal-700/[0.12] text-teal-800 text-[11px] font-bold tracking-wide">
                            ${escapeHtml(item.refId)}
                        </span>

                        <h3 class="mt-1 text-[14.5px] font-bold text-slateClinic leading-snug break-words">
                            ${escapeHtml(item.patientName)}
                        </h3>

                        <p class="text-[12.5px] text-slateClinic/70 break-all">
                            ${escapeHtml(item.phoneNumber)}
                        </p>

                        <p class="mt-1 text-[12px] font-semibold text-teal-800">
                            Doctor: ${escapeHtml(item.doctorName || 'Not specified')}
                        </p>
                    </div>

                    <div class="flex xs:flex-col items-center xs:items-end gap-2 xs:gap-0.5 shrink-0">
                        <div class="text-[12.5px] font-semibold text-teal-900">
                            ${escapeHtml(item.date)}
                        </div>

                        <div class="text-[12px] font-medium text-slateClinic/70">
                            ${escapeHtml(formatTime(item.time))}
                        </div>
                    </div>
                </div>

                ${item.notes ? `
                    <p class="mt-2 pt-2 border-t border-slateClinic/10 text-[12px] text-slateClinic/80 break-words">
                        ${escapeHtml(item.notes)}
                    </p>
                ` : ''}

                <div class="mt-3 pt-2 border-t border-slateClinic/10 flex flex-wrap items-center justify-end gap-2">
                    ${isConfirming ? `
                        <span class="text-[11.5px] text-rose-700 font-medium mr-auto">
                            Cancel this booking?
                        </span>

                        <button type="button"
                            data-action="abort-delete"
                            class="px-3 py-1.5 rounded-full bg-slateClinic/10 text-slateClinic text-[11.5px] font-semibold">
                            Keep
                        </button>

                        <button type="button"
                            data-action="confirm-delete"
                            data-id="${escapeHtml(item.id)}"
                            class="px-3 py-1.5 rounded-full bg-rose-600 text-white text-[11.5px] font-semibold">
                            Confirm / بەلێ
                        </button>
                    ` : `
                        <button type="button"
                            data-action="request-delete"
                            data-id="${escapeHtml(item.id)}"
                            class="px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11.5px] font-semibold">
                            Cancel / هەلوەشاندن
                        </button>
                    `}
                </div>
            `;

            savedListContainer.appendChild(card);
        });
    }

    function showConfirmationModal(booking) {
        confirmRefId.textContent = booking.refId;
        confirmName.textContent = booking.patientName;
        confirmPhone.textContent = booking.phoneNumber;
        confirmDate.textContent = booking.date;
        confirmTime.textContent = formatTime(booking.time);

        if (booking.notes) {
            confirmNotes.textContent = booking.notes;
            confirmNotesRow.classList.remove('hidden');
        } else {
            confirmNotesRow.classList.add('hidden');
        }

        confirmationModal.classList.remove('hidden');
    }

    function hideConfirmationModal() {
        confirmationModal.classList.add('hidden');
    }

    function showSavedModal() {
        pendingDeleteId = null;
        renderSavedList();
        savedModal.classList.remove('hidden');
    }

    function hideSavedModal() {
        pendingDeleteId = null;
        savedModal.classList.add('hidden');
    }

    function validateForm() {
        let isValid = true;

        const nameVal = patientNameInput.value.trim();
        const phoneVal = phoneNumberInput.value.trim();
        const dateVal = appointmentDateInput.value;
        const timeVal = appointmentTimeInput.value;
        const doctorVal = doctorSelect.value;

        if (!nameVal) {
            setFieldError(
                patientNameInput,
                'Please enter patient name / تکایە ناڤێ نەخۆشی بنڤیسە'
            );
            isValid = false;
        } else {
            setFieldError(patientNameInput, '');
        }

        if (!phoneVal || phoneVal.replace(/[^0-9+]/g, '').length < 6) {
            setFieldError(phoneNumberInput, 'Please enter a valid phone number.');
            isValid = false;
        } else {
            setFieldError(phoneNumberInput, '');
        }

        if (!doctorVal) {
            setFieldError(doctorSelect, 'Please select a doctor.');
            isValid = false;
        } else {
            setFieldError(doctorSelect, '');
        }

        if (!dateVal) {
            setFieldError(appointmentDateInput, 'Select a date.');
            isValid = false;
        } else {
            setFieldError(appointmentDateInput, '');
        }

        if (!timeVal) {
            setFieldError(appointmentTimeInput, 'Select a time.');
            isValid = false;
        } else {
            setFieldError(appointmentTimeInput, '');
        }

        return isValid;
    }

    [
        patientNameInput,
        phoneNumberInput,
        appointmentDateInput,
        appointmentTimeInput,
        doctorSelect
    ].forEach(input => {
        input.addEventListener('input', () => {
            setFieldError(input, '');

            if (input.type === 'date' || input.type === 'time') {
                syncPickerStyle(input);
            }
        });

        input.addEventListener('change', () => {
            setFieldError(input, '');
        });
    });

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        if (!validateForm()) return;

        const selectedOption =
            doctorSelect.options[doctorSelect.selectedIndex];

        const booking = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            refId: generateRefId(),
            patientName: patientNameInput.value.trim(),
            phoneNumber: phoneNumberInput.value.trim(),
            date: appointmentDateInput.value,
            time: appointmentTimeInput.value,
            doctorId: Number(doctorSelect.value),
            doctorName: selectedOption.textContent,
            notes: notesInput.value.trim(),
            createdAt: new Date().toISOString(),
            backendId: null,
            status: 'Pending'
        };

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    patientName: booking.patientName,
                    phoneNumber: booking.phoneNumber,
                    appointmentDate: booking.date,
                    appointmentTime: booking.time,
                    notes: booking.notes,
                    doctorId: booking.doctorId
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || `Server error ${response.status}`);
            }

            const savedVisit = await response.json();

            booking.backendId = savedVisit.id;
            booking.status = savedVisit.status || 'Pending';

            if (!booking.backendId) {
                throw new Error('The server did not return an appointment ID.');
            }

        } catch (error) {
            console.error('Appointment booking error:', error);

            let reason = '';

            try {
                const parsed = JSON.parse(error.message);
                reason = parsed.error || parsed.message || '';
            } catch (e) {
                reason = '';
            }

            alert(
                'Appointment could not be saved.\n' +
                (reason ? reason + '\n' : '') +
                'Randevu kaydedilemedi.'
            );

            return;
        }

        const existing = getAppointments();
        existing.unshift(booking);

        saveAppointments(existing);
        updateSavedPill();
        showConfirmationModal(booking);
    });

    bookAnotherBtn.addEventListener('click', () => {
        form.reset();
        showDoctorInfo();

        syncPickerStyle(appointmentDateInput);
        syncPickerStyle(appointmentTimeInput);

        hideConfirmationModal();
        patientNameInput.focus();
    });

    viewFromConfirmBtn.addEventListener('click', () => {
        form.reset();
        showDoctorInfo();

        syncPickerStyle(appointmentDateInput);
        syncPickerStyle(appointmentTimeInput);

        hideConfirmationModal();
        showSavedModal();
    });

    openSavedBtn.addEventListener('click', showSavedModal);
    closeSavedModalBtn.addEventListener('click', hideSavedModal);

    savedListContainer.addEventListener('click', async function (e) {
        const btn = e.target.closest('button[data-action]');

        if (!btn) return;

        const action = btn.dataset.action;
        const id = btn.dataset.id;

        if (action === 'request-delete') {
            pendingDeleteId = id;
            renderSavedList();
            return;
        }

        if (action === 'abort-delete') {
            pendingDeleteId = null;
            renderSavedList();
            return;
        }

        if (action === 'confirm-delete') {
            const appointment = getAppointments().find(
                item => item.id === id
            );

            if (!appointment) return;

            if (!appointment.backendId) {
                alert('This appointment has no database ID and cannot be cancelled automatically.');
                return;
            }

            btn.disabled = true;
            btn.textContent = 'Cancelling...';

            try {
                const response = await fetch(
                    `${API_URL}/${appointment.backendId}`,
                    {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            status: 'Cancelled'
                        })
                    }
                );

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(errorText || 'Cancellation failed.');
                }

                const updated = getAppointments().filter(
                    item => item.id !== id
                );

                saveAppointments(updated);

                pendingDeleteId = null;
                updateSavedPill();
                renderSavedList();

                alert('Your appointment has been cancelled successfully.');

            } catch (error) {
                console.error('Cancellation error:', error);

                alert('Could not cancel the appointment. Please try again.');

                btn.disabled = false;
                btn.textContent = 'Confirm / بەلێ';
            }
        }
    });

    [confirmationModal, savedModal].forEach(modal => {
        modal.addEventListener('click', e => {
            if (e.target === modal) {
                hideConfirmationModal();
                hideSavedModal();
            }
        });
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            hideConfirmationModal();
            hideSavedModal();
        }
    });

    syncPickerStyle(appointmentDateInput);
    syncPickerStyle(appointmentTimeInput);

    updateSavedPill();
    loadDoctors();

})();