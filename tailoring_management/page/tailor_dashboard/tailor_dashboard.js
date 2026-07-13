// Copyright (c) 2026, NexGen ERP Technologies and contributors
// For license information, please see license.txt

(function() {
	// Check if running inside Frappe Desk or standalone browser
	const inFrappe = typeof frappe !== 'undefined';

	// Initial Mock Data for testing and standalone demonstration
	const defaultCustomers = [
		{ name: "SALENDAR BHAI", mobile: "9099041973", height: "172", weight: "74" },
		{ name: "SUNIL BHAI", mobile: "9510787766", height: "168", weight: "68" },
		{ name: "SHYAM BHAI", mobile: "8562079821", height: "175", weight: "82" },
		{ name: "AADARSH MISHRA", mobile: "8738803670", height: "180", weight: "70" },
		{ name: "YASH MISHRA", mobile: "875533435", height: "170", weight: "65" }
	];

	const defaultMeasurements = {
		"9099041973": {
			customer_name: "SALENDAR BHAI",
			mobile_no: "9099041973",
			height: "172",
			weight: "74",
			shirt_length: "29",
			shirt_chest: "42 / 46 / 46",
			shirt_front: "13 / 13 / 13",
			shirt_shoulder: "19½",
			shirt_sleeve: "25¾ / 20 / 10 / 16",
			shirt_collar: "17½",
			shirt_cuff: "10¼ / 2½",
			one_pocket: true,
			in_patti: true,
			side_cut: true,
			pant_length: "42",
			pant_kamar: "39¼ / 44",
			pant_jola: "26½ / 27",
			pant_ghtan: "22 / 17",
			grip: true,
			back_1_pocket_luppi: true,
			chirwa: true,
			chapti_2: true,
			bina_chapti: true,
			front_press: true,
			mohri_stitch: true
		}
	};

	const defaultBills = [
		{
			bill_no: "TAIL-BILL-2026-0001",
			customer_name: "SALENDAR BHAI",
			mobile_no: "9099041973",
			bill_date: "2026-07-13",
			trial_date: "2026-07-13",
			delivery_date: "2026-07-15",
			items: [
				{ item_name: "SHIRT", pcs: 1, rate: 400, amount: 400 },
				{ item_name: "PANT", pcs: 1, rate: 500, amount: 500 }
			],
			extra: 0,
			fabric_amt: 0,
			grand_total: 900,
			kasar: 0,
			paid_amount: 0,
			due_amount: 900,
			status: "Counter",
			remark: "Urgent delivery needed."
		},
		{
			bill_no: "TAIL-BILL-2026-0002",
			customer_name: "SUNIL BHAI",
			mobile_no: "9510787766",
			bill_date: "2026-07-10",
			trial_date: "2026-07-10",
			delivery_date: "2026-07-16",
			items: [
				{ item_name: "SHIRT", pcs: 5, rate: 400, amount: 2000 }
			],
			extra: 0,
			fabric_amt: 0,
			grand_total: 2000,
			kasar: 0,
			paid_amount: 2000,
			due_amount: 0,
			status: "Cutting",
			remark: "Fit checks done."
		},
		{
			bill_no: "TAIL-BILL-2026-0003",
			customer_name: "SHYAM BHAI",
			mobile_no: "8562079821",
			bill_date: "2026-07-12",
			trial_date: "2026-07-12",
			delivery_date: "2026-07-17",
			items: [
				{ item_name: "SHIRT", pcs: 2, rate: 400, amount: 800 },
				{ item_name: "PANT", pcs: 2, rate: 500, amount: 1000 }
			],
			extra: 0,
			fabric_amt: 1800,
			grand_total: 3600,
			kasar: 0,
			paid_amount: 1800,
			due_amount: 1800,
			status: "Stitching",
			remark: ""
		}
	];

	// Tailor directory for assignments
	const defaultTailors = [
		{ id: "T01", name: "Ramesh Kumar (Shirt Master)" },
		{ id: "T02", name: "Suresh Lal (Pant Master)" },
		{ id: "T03", name: "Amit Sharma (General)" }
	];

	// Initialize Database in LocalStorage if not exists
	function initDatabase() {
		if (!localStorage.getItem('tf_customers')) {
			localStorage.setItem('tf_customers', JSON.stringify(defaultCustomers));
		}
		if (!localStorage.getItem('tf_measurements')) {
			localStorage.setItem('tf_measurements', JSON.stringify(defaultMeasurements));
		}
		if (!localStorage.getItem('tf_bills')) {
			localStorage.setItem('tf_bills', JSON.stringify(defaultBills));
		}
		if (!localStorage.getItem('tf_tailors')) {
			localStorage.setItem('tf_tailors', JSON.stringify(defaultTailors));
		}
	}

	// Wrapper Page Load hook for Frappe
	if (inFrappe) {
		frappe.pages['tailor_dashboard'].on_page_load = function(wrapper) {
			initDatabase();
			let page = frappe.ui.make_app_page({
				parent: wrapper,
				title: __('TailorFlow Workshop'),
				single_column: true
			});

			// Render HTML Template
			$(wrapper).find('.layout-main-section').empty().append(frappe.render_template('tailor_dashboard', {}));
			
			// Initialize logic
			initDashboard(wrapper);
		};
	} else {
		// Standalone window loader
		window.addEventListener('DOMContentLoaded', () => {
			initDatabase();
			initDashboard(document.body);
		});
	}

	// Main Core Logic
	function initDashboard(container) {
		const $c = (selector) => container.querySelector(selector);
		const $$c = (selector) => container.querySelectorAll(selector);

		let activeRole = 'counter';
		let activeSubtab = 'measurement-intake';
		let webcamStream = null;
		let capturedImageBase64 = null;

		// 1. Role switcher binding
		const roleSelect = $c('#tf-role-select');
		if (roleSelect) {
			roleSelect.addEventListener('change', (e) => {
				activeRole = e.target.value;
				
				// Hide all panels
				$$c('.tf-panel').forEach(p => p.classList.remove('active'));
				
				// Show selected panel
				if (activeRole === 'stitching-shirt') {
					$c('#panel-stitching-shirt').classList.add('active');
					renderStitchingQueue('SHIRT');
				} else if (activeRole === 'stitching-pant') {
					$c('#panel-stitching-pant').classList.add('active');
					renderStitchingQueue('PANT');
				} else {
					$c(`#panel-${activeRole}`).classList.add('active');
				}

				// Trigger renders based on role
				if (activeRole === 'counter') {
					updateMetrics();
					if (activeSubtab === 'delivery-alerts') renderDeliveryAlerts();
				} else if (activeRole === 'cutting') {
					renderCuttingQueue();
				} else if (activeRole === 'kaj-button') {
					renderKajQueue();
				} else if (activeRole === 'press') {
					renderPressQueue();
				}
			});
		}

		// 2. Counter Sub-Tabs binding
		$$c('.tf-tab-btn').forEach(btn => {
			btn.addEventListener('click', (e) => {
				$$c('.tf-tab-btn').forEach(b => b.classList.remove('active'));
				e.target.classList.add('active');
				
				activeSubtab = e.target.getAttribute('data-subtab');
				$$c('.tf-subpanel').forEach(p => p.classList.remove('active'));
				$c(`#sub-panel-${activeSubtab}` || `#subtab-${activeSubtab}`).classList.add('active');

				if (activeSubtab === 'delivery-alerts') {
					renderDeliveryAlerts();
				}
			});
		});

		// 3. Database operations with ERPNext check
		function fetchCustomers() {
			if (inFrappe) {
				return frappe.db.get_list('Customer', { fields: ['name', 'customer_name', 'mobile_no'] });
			}
			return JSON.parse(localStorage.getItem('tf_customers') || '[]');
		}

		function getMeasurement(mobile) {
			const measurements = JSON.parse(localStorage.getItem('tf_measurements') || '{}');
			return measurements[mobile] || null;
		}

		function saveMeasurementToDb(doc) {
			const measurements = JSON.parse(localStorage.getItem('tf_measurements') || '{}');
			measurements[doc.mobile_no] = doc;
			localStorage.setItem('tf_measurements', JSON.stringify(measurements));

			// Save to customer list too
			const customers = JSON.parse(localStorage.getItem('tf_customers') || '[]');
			if (!customers.find(c => c.mobile === doc.mobile_no)) {
				customers.push({ name: doc.customer_name, mobile: doc.mobile_no, height: doc.height, weight: doc.weight });
				localStorage.setItem('tf_customers', JSON.stringify(customers));
			}

			if (inFrappe) {
				frappe.call({
					method: 'frappe.desk.form.save.savedocs',
					args: {
						doc: JSON.stringify({
							doctype: 'Tailoring Measurement',
							...doc
						}),
						action: 'Save'
					}
				});
			}
		}

		function saveBillToDb(bill) {
			const bills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
			bills.push(bill);
			localStorage.setItem('tf_bills', JSON.stringify(bills));

			if (inFrappe) {
				frappe.call({
					method: 'frappe.desk.form.save.savedocs',
					args: {
						doc: JSON.stringify({
							doctype: 'Tailoring Bill',
							naming_series: 'TAIL-BILL-.YYYY.-',
							...bill,
							items: bill.items.map(i => ({ doctype: 'Tailoring Bill Item', ...i }))
						}),
						action: 'Save'
					}
				});
			}
		}

		// 4. Client Search logic in Measurement
		const btnSearch = $c('#btn-search-customer');
		if (btnSearch) {
			btnSearch.addEventListener('click', () => {
				const mobile = $c('#m-mobile').value.trim();
				if (!mobile) return alert("Please enter mobile number.");
				
				const m = getMeasurement(mobile);
				if (m) {
					$c('#m-name').value = m.customer_name;
					$c('#m-height').value = m.height || '';
					$c('#m-weight').value = m.weight || '';
					$c('#m-other').value = m.other || '';

					// Populate Shirt
					$c('#ms-length').value = m.shirt_length || '';
					$c('#ms-chest').value = m.shirt_chest || '';
					$c('#ms-front').value = m.shirt_front || '';
					$c('#ms-shoulder').value = m.shirt_shoulder || '';
					$c('#ms-sleeve').value = m.shirt_sleeve || '';
					$c('#ms-collar').value = m.shirt_collar || '';
					$c('#ms-cuff').value = m.shirt_cuff || '';

					// Checkboxes shirt
					const shirtCbs = [
						'box_patti', 'in_patti', 'bina_pocket', 'side_cover', 'sleeve_box_luppi',
						'two_pocket_plain', 'no_shoulder', 'pocket_kaj_button', 'one_pocket',
						'sten_button_inner', 'logo_front', 'logo_pocket', 'sleeve_button',
						'sleeve_box_patti', 'american_collar_2', 'sten_inner', 'double_stitch',
						'sten_collar', 'open_shirt', 'apple_cut', 'kaj_patti_1_25', 'kaj_patti_1',
						'point_collar', 'american_collar_1_5', 'side_cut', 'bottom_fold',
						'round_cut', 'square_cut', 'double_yoke', 'inside_pocket'
					];
					shirtCbs.forEach(cb => {
						const elem = $c(`#cs-${cb.replace(/_/g, '-')}`);
						if (elem) elem.checked = !!m[cb];
					});

					// Populate Pant
					$c('#mp-length').value = m.pant_length || '';
					$c('#mp-kamar').value = m.pant_kamar || '';
					$c('#mp-jola').value = m.pant_jola || '';
					$c('#mp-ghtan').value = m.pant_ghtan || '';

					// Checkboxes pant
					const pantCbs = [
						'back_2_pocket_luppi', 'grip', 'front_double_luppi', 'back_1_pocket_luppi',
						'cross_press', 'luppi_stitch', 'pocket_length_14', 'chirwa', 'chapti_1',
						'chapti_2', 'bina_chapti', 'front_press', 'cut_pocket', 'cross_pocket',
						'side_pocket', 'l_pocket', 'watch_pocket_2', 'back_1_pocket', 'back_2_pocket',
						'no_grip', 'side_single_stitch', 'side_double_stitch', 'mohri_stitch', 'mohri_turpai'
					];
					pantCbs.forEach(cb => {
						const elem = $c(`#cp-${cb.replace(/_/g, '-')}`);
						if (elem) elem.checked = !!m[cb];
					});

					if (m.fabric_image) {
						capturedImageBase64 = m.fabric_image;
						$c('#fabric-preview-container').innerHTML = `<img src="${m.fabric_image}" alt="Reference">`;
					}
					alert("Client measurements found & loaded.");
				} else {
					// Prepopulate name if customer exists in general database
					const customers = fetchCustomers();
					const customer = customers.find(c => c.mobile === mobile || c.mobile_no === mobile);
					if (customer) {
						$c('#m-name').value = customer.customer_name || customer.name;
						alert("Customer profile found, measurements are empty.");
					} else {
						alert("New customer. Please fill in details.");
					}
				}
			});
		}

		// 5. Webcam & Photo Upload Capture logic
		const btnCamera = $c('#btn-camera-capture');
		const cameraModal = $c('#camera-modal');
		const cameraClose = $c('#camera-modal-close');
		const btnSnap = $c('#btn-snap-photo');
		const btnCancel = $c('#btn-cancel-capture');
		const video = $c('#webcam-video');
		const canvas = $c('#webcam-canvas');

		if (btnCamera) {
			btnCamera.addEventListener('click', async () => {
				cameraModal.classList.add('active');
				try {
					webcamStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
					video.srcObject = webcamStream;
				} catch (err) {
					console.error("Camera access failed:", err);
					alert("Could not access camera. Please upload an image instead.");
					cameraModal.classList.remove('active');
				}
			});
		}

		function stopWebcam() {
			if (webcamStream) {
				webcamStream.getTracks().forEach(track => track.stop());
				webcamStream = null;
			}
			cameraModal.classList.remove('active');
		}

		if (cameraClose) cameraClose.addEventListener('click', stopWebcam);
		if (btnCancel) btnCancel.addEventListener('click', stopWebcam);

		if (btnSnap) {
			btnSnap.addEventListener('click', () => {
				const ctx = canvas.getContext('2d');
				canvas.width = video.videoWidth;
				canvas.height = video.videoHeight;
				ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
				
				capturedImageBase64 = canvas.toDataURL('image/jpeg');
				$c('#fabric-preview-container').innerHTML = `<img src="${capturedImageBase64}" alt="Reference">`;
				stopWebcam();
			});
		}

		const fileUpload = $c('#file-fabric-upload');
		const btnUpload = $c('#btn-file-select');
		if (btnUpload && fileUpload) {
			btnUpload.addEventListener('click', () => fileUpload.click());
			fileUpload.addEventListener('change', (e) => {
				const file = e.target.files[0];
				if (file) {
					const reader = new FileReader();
					reader.onload = function(evt) {
						capturedImageBase64 = evt.target.result;
						$c('#fabric-preview-container').innerHTML = `<img src="${capturedImageBase64}" alt="Uploaded Reference">`;
					};
					reader.readAsDataURL(file);
				}
			});
		}

		// Clear Form Measurements
		$c('#btn-clear-measurements').addEventListener('click', () => {
			$c('#measurement-form').reset();
			$c('#fabric-preview-container').innerHTML = '';
			capturedImageBase64 = null;
		});

		// Save Measurements
		$c('#measurement-form').addEventListener('submit', (e) => {
			e.preventDefault();
			const mobile = $c('#m-mobile').value.trim();
			const name = $c('#m-name').value.trim();
			
			if (!mobile || !name) return alert("Mobile and Name are required!");

			const doc = {
				customer_name: name,
				mobile_no: mobile,
				height: $c('#m-height').value,
				weight: $c('#m-weight').value,
				other: $c('#m-other').value,
				fabric_image: capturedImageBase64,
				
				// Shirt
				shirt_length: $c('#ms-length').value,
				shirt_chest: $c('#ms-chest').value,
				shirt_front: $c('#ms-front').value,
				shirt_shoulder: $c('#ms-shoulder').value,
				shirt_sleeve: $c('#ms-sleeve').value,
				shirt_collar: $c('#ms-collar').value,
				shirt_cuff: $c('#ms-cuff').value,

				// Pant
				pant_length: $c('#mp-length').value,
				pant_kamar: $c('#mp-kamar').value,
				pant_jola: $c('#mp-jola').value,
				pant_ghtan: $c('#mp-ghtan').value
			};

			// Shirt Checkboxes
			const shirtCbs = [
				'box_patti', 'in_patti', 'bina_pocket', 'side_cover', 'sleeve_box_luppi',
				'two_pocket_plain', 'no_shoulder', 'pocket_kaj_button', 'one_pocket',
				'sten_button_inner', 'logo_front', 'logo_pocket', 'sleeve_button',
				'sleeve_box_patti', 'american_collar_2', 'sten_inner', 'double_stitch',
				'sten_collar', 'open_shirt', 'apple_cut', 'kaj_patti_1_25', 'kaj_patti_1',
				'point_collar', 'american_collar_1_5', 'side_cut', 'bottom_fold',
				'round_cut', 'square_cut', 'double_yoke', 'inside_pocket'
			];
			shirtCbs.forEach(cb => {
				const elem = $c(`#cs-${cb.replace(/_/g, '-')}`);
				doc[cb] = elem ? elem.checked : false;
			});

			// Pant Checkboxes
			const pantCbs = [
				'back_2_pocket_luppi', 'grip', 'front_double_luppi', 'back_1_pocket_luppi',
				'cross_press', 'luppi_stitch', 'pocket_length_14', 'chirwa', 'chapti_1',
				'chapti_2', 'bina_chapti', 'front_press', 'cut_pocket', 'cross_pocket',
				'side_pocket', 'l_pocket', 'watch_pocket_2', 'back_1_pocket', 'back_2_pocket',
				'no_grip', 'side_single_stitch', 'side_double_stitch', 'mohri_stitch', 'mohri_turpai'
			];
			pantCbs.forEach(cb => {
				const elem = $c(`#cp-${cb.replace(/_/g, '-')}`);
				doc[cb] = elem ? elem.checked : false;
			});

			saveMeasurementToDb(doc);
			alert("Measurements saved successfully!");

			// Open print slip modal for Cutting Master sheet
			openPrintSlip('measurement', doc);
		});


		// 6. BILLING FORM SECTION
		let billingRowsCount = 0;
		const billingTbody = $c('#billing-items-table tbody');

		// Autocomplete customer info when searching mobile on Billing
		const bMobileInput = $c('#b-mobile');
		if (bMobileInput) {
			bMobileInput.addEventListener('input', (e) => {
				const mobile = e.target.value.trim();
				const m = getMeasurement(mobile);
				if (m) {
					$c('#b-name').value = m.customer_name;
				} else {
					$c('#b-name').value = '';
				}
			});
		}

		function addBillingRow(itemName = '', pcs = 0, rate = 0) {
			billingRowsCount++;
			const tr = document.createElement('tr');
			tr.id = `bill-row-${billingRowsCount}`;
			tr.innerHTML = `
				<td>${billingRowsCount}</td>
				<td>
					<select class="tf-select item-selector" style="width:100%">
						<option value="SHIRT" ${itemName === 'SHIRT' ? 'selected' : ''}>SHIRT</option>
						<option value="PANT" ${itemName === 'PANT' ? 'selected' : ''}>PANT</option>
						<option value="BLAZER" ${itemName === 'BLAZER' ? 'selected' : ''}>BLAZER</option>
						<option value="KURTA" ${itemName === 'KURTA' ? 'selected' : ''}>KURTA</option>
						<option value="SAFARI" ${itemName === 'SAFARI' ? 'selected' : ''}>SAFARI</option>
						<option value="PAYJAMA" ${itemName === 'PAYJAMA' ? 'selected' : ''}>PAYJAMA</option>
						<option value="CHUDIDAR" ${itemName === 'CHUDIDAR' ? 'selected' : ''}>CHUDIDAR</option>
					</select>
				</td>
				<td><input type="number" class="pcs-input" value="${pcs}" min="0"></td>
				<td><input type="number" class="rate-input" value="${rate}" min="0"></td>
				<td><input type="number" class="amt-input" readonly value="${pcs * rate}"></td>
				<td><button type="button" class="tf-btn danger btn-remove-row">🗑</button></td>
			`;

			// Row event listeners
			const pcsInput = tr.querySelector('.pcs-input');
			const rateInput = tr.querySelector('.rate-input');
			const amtInput = tr.querySelector('.amt-input');

			const calcRow = () => {
				const val = (parseInt(pcsInput.value) || 0) * (parseFloat(rateInput.value) || 0);
				amtInput.value = val;
				calculateBillTotals();
			};

			pcsInput.addEventListener('input', calcRow);
			rateInput.addEventListener('input', calcRow);
			tr.querySelector('.btn-remove-row').addEventListener('click', () => {
				tr.remove();
				reIndexBillingRows();
				calculateBillTotals();
			});

			billingTbody.appendChild(tr);
			calculateBillTotals();
		}

		function reIndexBillingRows() {
			let idx = 1;
			billingTbody.querySelectorAll('tr').forEach(tr => {
				tr.querySelector('td:first-child').innerText = idx++;
			});
			billingRowsCount = idx - 1;
		}

		function calculateBillTotals() {
			let subtotal = 0;
			billingTbody.querySelectorAll('tr').forEach(tr => {
				subtotal += parseFloat(tr.querySelector('.amt-input').value) || 0;
			});

			const extra = parseFloat($c('#b-extra').value) || 0;
			const fabric = parseFloat($c('#b-fabric-amt').value) || 0;
			const grandTotal = subtotal + extra + fabric;

			const kasar = parseFloat($c('#b-kasar').value) || 0;
			const paid = parseFloat($c('#b-paid-amount').value) || 0;
			const due = grandTotal - kasar - paid;

			$c('#b-grand-total').value = grandTotal;
			$c('#b-due-amount').value = due;
		}

		$c('#btn-add-bill-row').addEventListener('click', () => addBillingRow('SHIRT', 1, 400));
		
		// Event list on outer inputs
		['b-extra', 'b-fabric-amt', 'b-kasar', 'b-paid-amount'].forEach(id => {
			$c(`#${id}`).addEventListener('input', calculateBillTotals);
		});

		// Clear billing form
		$c('#btn-clear-billing').addEventListener('click', () => {
			$c('#billing-form').reset();
			billingTbody.innerHTML = '';
			billingRowsCount = 0;
			// Default rows
			addBillingRow('SHIRT', 1, 400);
			addBillingRow('PANT', 1, 500);
		});

		// Submit Bill Form
		$c('#billing-form').addEventListener('submit', (e) => {
			e.preventDefault();
			const mobile = $c('#b-mobile').value.trim();
			const name = $c('#b-name').value.trim();
			
			if (!mobile || !name) return alert("Search and select a customer with measurements first.");

			const items = [];
			billingTbody.querySelectorAll('tr').forEach(tr => {
				items.push({
					item_name: tr.querySelector('.item-selector').value,
					pcs: parseInt(tr.querySelector('.pcs-input').value) || 0,
					rate: parseFloat(tr.querySelector('.rate-input').value) || 0,
					amount: parseFloat(tr.querySelector('.amt-input').value) || 0
				});
			});

			if (items.length === 0) return alert("Please add at least one item to the bill.");

			const billNo = `TAIL-BILL-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`;
			const bill = {
				bill_no: billNo,
				customer_name: name,
				mobile_no: mobile,
				bill_date: $c('#b-trial-date').value || new Date().toISOString().split('T')[0],
				trial_date: $c('#b-trial-date').value || new Date().toISOString().split('T')[0],
				delivery_date: $c('#b-delivery-date').value || new Date().toISOString().split('T')[0],
				items: items,
				extra: parseFloat($c('#b-extra').value) || 0,
				fabric_amt: parseFloat($c('#b-fabric-amt').value) || 0,
				grand_total: parseFloat($c('#b-grand-total').value) || 0,
				kasar: parseFloat($c('#b-kasar').value) || 0,
				paid_amount: parseFloat($c('#b-paid-amount').value) || 0,
				due_amount: parseFloat($c('#b-due-amount').value) || 0,
				status: 'Counter',
				remark: $c('#b-remark').value
			};

			saveBillToDb(bill);
			alert("Bill Entry created successfully!");
			updateMetrics();
			
			// Open invoice print modal
			openPrintSlip('invoice', bill);
			
			// Send WhatsApp Booking Alert
			sendWhatsAppAlert(bill, 'booking');

			$c('#btn-clear-billing').click();
		});

		// 7. FABRIC SALES FORM SECTION
		let fabricRowsCount = 0;
		const fabricTbody = $c('#fabric-items-table tbody');

		function addFabricRow() {
			fabricRowsCount++;
			const tr = document.createElement('tr');
			tr.id = `fabric-row-${fabricRowsCount}`;
			tr.innerHTML = `
				<td>${fabricRowsCount}</td>
				<td><input type="text" class="taka-input" placeholder="Taka / Roll No" required></td>
				<td><input type="text" class="particulars-input" placeholder="Particulars / Brand"></td>
				<td><input type="number" class="qty-meters-input" value="1.00" step="0.01" min="0"></td>
				<td><input type="number" class="rate-mtr-input" value="500" min="0"></td>
				<td><input type="number" class="fabric-amt-input" readonly value="500"></td>
				<td><button type="button" class="tf-btn danger btn-remove-row">🗑</button></td>
			`;

			const qtyInput = tr.querySelector('.qty-meters-input');
			const rateInput = tr.querySelector('.rate-mtr-input');
			const amtInput = tr.querySelector('.fabric-amt-input');

			const calcRow = () => {
				const val = (parseFloat(qtyInput.value) || 0) * (parseFloat(rateInput.value) || 0);
				amtInput.value = val.toFixed(2);
				calculateFabricTotals();
			};

			qtyInput.addEventListener('input', calcRow);
			rateInput.addEventListener('input', calcRow);
			tr.querySelector('.btn-remove-row').addEventListener('click', () => {
				tr.remove();
				reIndexFabricRows();
				calculateFabricTotals();
			});

			fabricTbody.appendChild(tr);
			calculateFabricTotals();
		}

		function reIndexFabricRows() {
			let idx = 1;
			fabricTbody.querySelectorAll('tr').forEach(tr => {
				tr.querySelector('td:first-child').innerText = idx++;
			});
			fabricRowsCount = idx - 1;
		}

		function calculateFabricTotals() {
			let totalMtrs = 0;
			let subtotal = 0;
			
			fabricTbody.querySelectorAll('tr').forEach(tr => {
				totalMtrs += parseFloat(tr.querySelector('.qty-meters-input').value) || 0;
				subtotal += parseFloat(tr.querySelector('.fabric-amt-input').value) || 0;
			});

			const disPct = parseFloat($c('#f-dis-pct').value) || 0;
			let discount = parseFloat($c('#f-discount').value) || 0;

			if (disPct > 0) {
				discount = subtotal * (disPct / 100);
				$c('#f-discount').value = discount.toFixed(2);
			}

			const netAmt = subtotal - discount;
			const paid = parseFloat($c('#f-paid-amount').value) || 0;
			const due = netAmt - paid;

			$c('#f-total-mtrs').value = totalMtrs.toFixed(2);
			$c('#f-total-amt').value = subtotal.toFixed(2);
			$c('#f-net-amt').value = netAmt.toFixed(2);
			$c('#f-due-amount').value = due.toFixed(2);
		}

		$c('#btn-add-fabric-row').addEventListener('click', addFabricRow);

		$c('#f-dis-pct').addEventListener('input', () => {
			calculateFabricTotals();
		});
		$c('#f-discount').addEventListener('input', () => {
			$c('#f-dis-pct').value = 0; // Clear percentage if manual value inputted
			calculateFabricTotals();
		});
		$c('#f-paid-amount').addEventListener('input', calculateFabricTotals);

		$c('#btn-clear-fabric').addEventListener('click', () => {
			$c('#fabric-form').reset();
			fabricTbody.innerHTML = '';
			fabricRowsCount = 0;
			addFabricRow();
		});

		$c('#fabric-form').addEventListener('submit', (e) => {
			e.preventDefault();
			const mobile = $c('#f-mobile').value.trim();
			const name = $c('#f-name').value.trim();
			if (!mobile || !name) return alert("Client details required.");

			const items = [];
			fabricTbody.querySelectorAll('tr').forEach(tr => {
				items.push({
					taka_number: tr.querySelector('.taka-input').value,
					particulars: tr.querySelector('.particulars-input').value,
					qty_meters: parseFloat(tr.querySelector('.qty-meters-input').value) || 0,
					rate: parseFloat(tr.querySelector('.rate-mtr-input').value) || 0,
					amount: parseFloat(tr.querySelector('.fabric-amt-input').value) || 0
				});
			});

			if (items.length === 0) return alert("Add at least one fabric roll row.");

			const doc = {
				bill_no: `TAIL-FAB-2026-${String(Math.floor(Math.random() * 9000) + 1000)}`,
				bill_date: $c('#f-date').value || new Date().toISOString().split('T')[0],
				customer_name: name,
				mobile_no: mobile,
				inv_no: $c('#f-inv-no').value,
				sales_items: items,
				total_mtrs: parseFloat($c('#f-total-mtrs').value),
				total_amt: parseFloat($c('#f-total-amt').value),
				net_amt: parseFloat($c('#f-net-amt').value),
				discount: parseFloat($c('#f-discount').value),
				paid_amount: parseFloat($c('#f-paid-amount').value),
				due_amount: parseFloat($c('#f-due-amount').value),
				account: $c('#f-account').value,
				haste: $c('#f-haste').value
			};

			// Save sales record
			const fabricSales = JSON.parse(localStorage.getItem('tf_fabric_sales') || '[]');
			fabricSales.push(doc);
			localStorage.setItem('tf_fabric_sales', JSON.stringify(fabricSales));

			if (inFrappe) {
				frappe.call({
					method: 'frappe.desk.form.save.savedocs',
					args: {
						doc: JSON.stringify({
							doctype: 'Fabric Sales Entry',
							naming_series: 'TAIL-FAB-.YYYY.-',
							...doc,
							sales_items: doc.sales_items.map(s => ({ doctype: 'Fabric Sales Item', ...s }))
						}),
						action: 'Save'
					}
				});
			}

			alert("Fabric Sales Entry saved successfully!");
			openPrintSlip('fabric', doc);
			$c('#btn-clear-fabric').click();
		});


		// 8. DELIVERY ALERTS & SEARCH
		function renderDeliveryAlerts() {
			const container = $c('#alerts-container');
			const searchVal = $c('#alert-search').value.toLowerCase();
			const bills = JSON.parse(localStorage.getItem('tf_bills') || '[]');

			// Filter out delivered bills
			const pendingBills = bills.filter(b => b.status !== 'Delivered');

			// Sort by delivery date
			pendingBills.sort((a, b) => new Date(a.delivery_date) - new Date(b.delivery_date));

			// Group by date
			const groups = {};
			pendingBills.forEach(b => {
				if (searchVal && !b.customer_name.toLowerCase().includes(searchVal) && !b.mobile_no.includes(searchVal)) {
					return;
				}
				if (!groups[b.delivery_date]) {
					groups[b.delivery_date] = [];
				}
				groups[b.delivery_date].push(b);
			});

			container.innerHTML = '';

			if (Object.keys(groups).length === 0) {
				container.innerHTML = `<div style="padding: 30px; text-align:center; color:var(--tf-text-secondary);">No pending deliveries found.</div>`;
				return;
			}

			for (const date in groups) {
				const list = groups[date];
				const headerDate = new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
				
				// Calculations for grouping
				let totalQty = 0;
				let totalAmt = 0;
				list.forEach(b => {
					b.items.forEach(i => totalQty += i.pcs);
					totalAmt += b.grand_total;
				});

				const groupDiv = document.createElement('div');
				groupDiv.className = 'date-group';
				groupDiv.innerHTML = `
					<div class="date-group-header">
						<span>📅 Delivery Date - ${headerDate} (Amount: ₹${totalAmt}, Qty: ${totalQty})</span>
					</div>
					<div class="date-group-body"></div>
				`;

				const body = groupDiv.querySelector('.date-group-body');
				list.forEach(b => {
					const itemsLabel = b.items.map(i => `${i.item_name} x ${i.pcs}`).join(', ');
					const row = document.createElement('div');
					row.className = 'alert-row';
					row.innerHTML = `
						<div class="customer-name">${b.customer_name}</div>
						<div>${b.mobile_no}</div>
						<div>Order #${b.bill_no.split('-').pop()}</div>
						<div>${b.trial_date}</div>
						<div class="item-badge">${itemsLabel}</div>
						<div style="font-weight:600; color:var(--tf-warning)">Due: ₹${b.due_amount}</div>
						<div class="alert-actions">
							<button class="tf-btn secondary btn-pay" data-bill="${b.bill_no}">💳 Pay</button>
							<button class="tf-btn success btn-wa" data-bill="${b.bill_no}">💬 Alert</button>
							<button class="tf-btn primary btn-deliver" data-bill="${b.bill_no}">🚚 Deliver</button>
						</div>
					`;

					row.querySelector('.btn-pay').addEventListener('click', () => {
						const payAmt = prompt(`Outstanding due for ${b.customer_name} is ₹${b.due_amount}. Enter amount to pay:`, b.due_amount);
						if (payAmt !== null) {
							const payment = parseFloat(payAmt) || 0;
							if (payment > b.due_amount) return alert("Payment exceeds outstanding due.");
							
							const allBills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
							const idx = allBills.findIndex(x => x.bill_no === b.bill_no);
							if (idx !== -1) {
								allBills[idx].paid_amount += payment;
								allBills[idx].due_amount -= payment;
								localStorage.setItem('tf_bills', JSON.stringify(allBills));
								alert("Payment updated!");
								renderDeliveryAlerts();
								updateMetrics();
							}
						}
					});

					row.querySelector('.btn-wa').addEventListener('click', () => {
						sendWhatsAppAlert(b, b.due_amount > 0 ? 'due_reminder' : 'ready_pickup');
					});

					row.querySelector('.btn-deliver').addEventListener('click', () => {
						if (b.due_amount > 0) {
							const confirmDeliver = confirm(`This order has a pending due of ₹${b.due_amount}. Do you want to settle the payment and deliver?`);
							if (!confirmDeliver) return;
							
							const allBills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
							const idx = allBills.findIndex(x => x.bill_no === b.bill_no);
							if (idx !== -1) {
								allBills[idx].paid_amount += b.due_amount;
								allBills[idx].due_amount = 0;
								allBills[idx].status = 'Delivered';
								localStorage.setItem('tf_bills', JSON.stringify(allBills));
							}
						} else {
							const allBills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
							const idx = allBills.findIndex(x => x.bill_no === b.bill_no);
							if (idx !== -1) {
								allBills[idx].status = 'Delivered';
								localStorage.setItem('tf_bills', JSON.stringify(allBills));
							}
						}
						alert("Order marked as Delivered and archived.");
						renderDeliveryAlerts();
						updateMetrics();
					});

					body.appendChild(row);
				});

				container.appendChild(groupDiv);
			}
		}

		$c('#alert-search').addEventListener('input', renderDeliveryAlerts);


		// 9. WORKSHOP WORKFLOWS
		// Stage progression: Counter -> Cutting -> Stitching -> Kaj Button -> Pressing -> Ready -> Delivered

		function renderCuttingQueue() {
			const container = $c('#cutting-jobs-container');
			const bills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
			
			// Show bills in "Counter" or "Cutting" stage
			const cuttingQueue = bills.filter(b => b.status === 'Counter' || b.status === 'Cutting');
			$c('#cutting-queue-badge').innerText = `${cuttingQueue.length} Pending`;

			container.innerHTML = '';
			if (cuttingQueue.length === 0) {
				container.innerHTML = `<div style="grid-column: span 3; text-align:center; padding:30px; color:var(--tf-text-secondary)">No jobs in cutting queue.</div>`;
				return;
			}

			cuttingQueue.forEach(b => {
				const m = getMeasurement(b.mobile_no) || {};
				const tailors = JSON.parse(localStorage.getItem('tf_tailors') || '[]');
				const card = document.createElement('div');
				card.className = 'tf-job-card';
				card.innerHTML = `
					<div class="job-header">
						<h3>Order #${b.bill_no.split('-').pop()}</h3>
						<span class="job-date">Delivery: ${b.delivery_date}</span>
					</div>
					<div class="job-client">
						<strong>${b.customer_name}</strong> (${b.mobile_no})
					</div>
					
					<div class="job-measurements-summary">
						<h4>📏 Cutting Specifications:</h4>
						<div class="measurements-compact-row">
							<div>Shirt: L:<span>${m.shirt_length || '-'}</span> C:<span>${m.shirt_chest || '-'}</span> F:<span>${m.shirt_front || '-'}</span> S:<span>${m.shirt_shoulder || '-'}</span> Sl:<span>${m.shirt_sleeve || '-'}</span></div>
							<div>Pant: L:<span>${m.pant_length || '-'}</span> W:<span>${m.pant_kamar || '-'}</span> J:<span>${m.pant_jola || '-'}</span> K:<span>${m.pant_ghtan || '-'}</span></div>
						</div>
					</div>

					<div class="form-group mb-10">
						<label>Assign Stitching Tailor:</label>
						<select class="tf-select tailor-select" style="width:100%">
							${tailors.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
						</select>
					</div>

					<div class="job-actions">
						<button class="tf-btn secondary btn-print-sheet">🖨 Print Cut Slip</button>
						<button class="tf-btn primary btn-mark-cut">⚡ Mark as Cut</button>
					</div>
				`;

				card.querySelector('.btn-print-sheet').addEventListener('click', () => {
					openPrintSlip('cutting_instruction', { bill: b, measurement: m });
				});

				card.querySelector('.btn-mark-cut').addEventListener('click', () => {
					const tailorId = card.querySelector('.tailor-select').value;
					const tailorName = card.querySelector('.tailor-select').options[card.querySelector('.tailor-select').selectedIndex].text;
					
					const allBills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
					const idx = allBills.findIndex(x => x.bill_no === b.bill_no);
					if (idx !== -1) {
						allBills[idx].status = 'Stitching';
						allBills[idx].assigned_tailor_id = tailorId;
						allBills[idx].assigned_tailor_name = tailorName;
						localStorage.setItem('tf_bills', JSON.stringify(allBills));
					}
					alert(`Garments marked as Cut! Dispatched to tailor: ${tailorName}`);
					renderCuttingQueue();
				});

				container.appendChild(card);
			});
		}

		function renderStitchingQueue(typeFilter) {
			const container = typeFilter === 'SHIRT' ? $c('#shirt-jobs-container') : $c('#pant-jobs-container');
			const badge = typeFilter === 'SHIRT' ? $c('#shirt-queue-badge') : $c('#pant-queue-badge');
			const bills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
			
			// Show bills in "Stitching" stage that contain the item type
			const stitchingQueue = bills.filter(b => b.status === 'Stitching');
			
			let filteredJobsCount = 0;
			container.innerHTML = '';

			stitchingQueue.forEach(b => {
				// Check if the bill has the specified item
				const hasItem = b.items.some(i => i.item_name.toUpperCase() === typeFilter);
				if (!hasItem) return;

				filteredJobsCount++;
				const m = getMeasurement(b.mobile_no) || {};

				let specHTML = '';
				let styleHTML = '';

				if (typeFilter === 'SHIRT') {
					specHTML = `L: <span>${m.shirt_length || '-'}</span> | C: <span>${m.shirt_chest || '-'}</span> | F: <span>${m.shirt_front || '-'}</span> | S: <span>${m.shirt_shoulder || '-'}</span> | Sl: <span>${m.shirt_sleeve || '-'}</span> | Collar: <span>${m.shirt_collar || '-'}</span>`;
					
					// Style checkboxes
					const styles = [];
					if (m.box_patti) styles.push("बॉक्स पट्टी");
					if (m.in_patti) styles.push("इन पट्टी");
					if (m.one_pocket) styles.push("1 पॉकेट");
					if (m.double_stitch) styles.push("डबल सिलाई");
					if (m.apple_cut) styles.push("एप्पल कट");
					if (m.round_cut) styles.push("गोल");
					styleHTML = styles.map(s => `<span class="style-badge">${s}</span>`).join(' ') || 'None';
				} else {
					specHTML = `L: <span>${m.pant_length || '-'}</span> | W: <span>${m.pant_kamar || '-'}</span> | J: <span>${m.pant_jola || '-'}</span> | K: <span>${m.pant_ghtan || '-'}</span>`;
					
					// Style checkboxes
					const styles = [];
					if (m.grip) styles.push("ग्रिप");
					if (m.chirwa) styles.push("चिरवा");
					if (m.chapti_2) styles.push("२ चपटी");
					if (m.front_press) styles.push("सामने प्रेस");
					if (m.mohri_stitch) styles.push("मोहरी में सिलाई");
					styleHTML = styles.map(s => `<span class="style-badge">${s}</span>`).join(' ') || 'None';
				}

				const card = document.createElement('div');
				card.className = 'tf-job-card';
				card.innerHTML = `
					<div class="job-header">
						<h3>Order #${b.bill_no.split('-').pop()} - ${typeFilter}</h3>
						<span class="job-date">Delivery: ${b.delivery_date}</span>
					</div>
					<div class="job-client">
						<strong>Customer: ${b.customer_name}</strong><br>
						<span style="color:var(--tf-accent)">Assigned to: ${b.assigned_tailor_name || 'General'}</span>
					</div>
					
					<div class="job-measurements-summary">
						<h4>📏 Tailor Specifications:</h4>
						<div class="measurements-compact-row">
							<div>${specHTML}</div>
						</div>
					</div>

					<div class="job-measurements-summary" style="margin-top:5px; background:rgba(255,255,255,0.02)">
						<h4 style="color:var(--tf-text-secondary)">Styling Checked:</h4>
						<div class="job-styles-summary">
							${styleHTML}
						</div>
					</div>

					<div class="job-actions">
						<button class="tf-btn secondary btn-view-instructions">📋 Specs Sheet</button>
						<button class="tf-btn success btn-stitch-done">🧵 Stitch Completed</button>
					</div>
				`;

				card.querySelector('.btn-view-instructions').addEventListener('click', () => {
					openPrintSlip('cutting_instruction', { bill: b, measurement: m });
				});

				card.querySelector('.btn-stitch-done').addEventListener('click', () => {
					// In a multi-item bill, wait until both items are done to move status
					// For simple simulation, move directly to Kaj Button
					const allBills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
					const idx = allBills.findIndex(x => x.bill_no === b.bill_no);
					if (idx !== -1) {
						allBills[idx].status = 'Kaj Button';
						localStorage.setItem('tf_bills', JSON.stringify(allBills));
					}
					alert("Stitching marked complete! Dispatched to Kaj & Button section.");
					renderStitchingQueue(typeFilter);
				});

				container.appendChild(card);
			});

			badge.innerText = `${filteredJobsCount} pending`;
		}

		function renderKajQueue() {
			const container = $c('#kaj-jobs-container');
			const bills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
			
			const kajQueue = bills.filter(b => b.status === 'Kaj Button');
			$c('#kaj-queue-badge').innerText = `${kajQueue.length} Pending`;

			container.innerHTML = '';
			if (kajQueue.length === 0) {
				container.innerHTML = `<div style="grid-column: span 3; text-align:center; padding:30px; color:var(--tf-text-secondary)">No garments in Kaj & Button queue.</div>`;
				return;
			}

			kajQueue.forEach(b => {
				const card = document.createElement('div');
				card.className = 'tf-job-card';
				card.innerHTML = `
					<div class="job-header">
						<h3>Order #${b.bill_no.split('-').pop()}</h3>
						<span class="job-date">Delivery: ${b.delivery_date}</span>
					</div>
					<div class="job-client">
						<strong>${b.customer_name}</strong> (${b.mobile_no})
					</div>
					
					<div class="job-measurements-summary">
						<h4>🎛 Items Details:</h4>
						<div>${b.items.map(i => `${i.item_name} x ${i.pcs}`).join(', ')}</div>
						<div style="color:var(--tf-warning); font-size:0.85rem; margin-top:5px;">Instruction: Add matching buttons & stitch neat buttonholes.</div>
					</div>

					<div class="job-actions">
						<button class="tf-btn primary btn-kaj-done">⚡ Finishing Completed</button>
					</div>
				`;

				card.querySelector('.btn-kaj-done').addEventListener('click', () => {
					const allBills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
					const idx = allBills.findIndex(x => x.bill_no === b.bill_no);
					if (idx !== -1) {
						allBills[idx].status = 'Pressing';
						localStorage.setItem('tf_bills', JSON.stringify(allBills));
					}
					alert("Finishing completed! Dispatched to Steam Press & QC.");
					renderKajQueue();
				});

				container.appendChild(card);
			});
		}

		function renderPressQueue() {
			const container = $c('#press-jobs-container');
			const bills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
			
			const pressQueue = bills.filter(b => b.status === 'Pressing');
			$c('#press-queue-badge').innerText = `${pressQueue.length} Pending`;

			container.innerHTML = '';
			if (pressQueue.length === 0) {
				container.innerHTML = `<div style="grid-column: span 3; text-align:center; padding:30px; color:var(--tf-text-secondary)">No garments in Pressing queue.</div>`;
				return;
			}

			pressQueue.forEach(b => {
				const card = document.createElement('div');
				card.className = 'tf-job-card';
				card.innerHTML = `
					<div class="job-header">
						<h3>Order #${b.bill_no.split('-').pop()}</h3>
						<span class="job-date">Delivery: ${b.delivery_date}</span>
					</div>
					<div class="job-client">
						<strong>${b.customer_name}</strong> (${b.mobile_no})
					</div>
					
					<div class="job-measurements-summary">
						<h4>🧼 Steam Press & packing:</h4>
						<div>${b.items.map(i => `${i.item_name} x ${i.pcs}`).join(', ')}</div>
						<div style="margin-top:10px;">
							<label style="cursor:pointer; display:inline-flex; align-items:center; gap:6px; font-size:0.85rem">
								<input type="checkbox" class="qc-check"> 🔍 Quality Check OK (Measurement verification & stitching check)
							</label>
						</div>
					</div>

					<div class="job-actions">
						<button class="tf-btn primary btn-press-done">📦 Pack & Send to Counter</button>
					</div>
				`;

				card.querySelector('.btn-press-done').addEventListener('click', () => {
					const isQc = card.querySelector('.qc-check').checked;
					if (!isQc) {
						const confirmQc = confirm("Are you sure you want to pack without checking Quality?");
						if (!confirmQc) return;
					}

					const allBills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
					const idx = allBills.findIndex(x => x.bill_no === b.bill_no);
					if (idx !== -1) {
						allBills[idx].status = 'Ready';
						localStorage.setItem('tf_bills', JSON.stringify(allBills));
					}
					alert("Garments packed & ready at the front desk counter! WhatsApp ready alert sent.");
					
					// Trigger WhatsApp notification link automatically
					sendWhatsAppAlert(b, 'ready_pickup');
					
					renderPressQueue();
				});

				container.appendChild(card);
			});
		}


		// 10. NOTIFICATION / WHATSAPP TEMPLATES
		function sendWhatsAppAlert(bill, templateType) {
			const mobile = bill.mobile_no.replace(/\D/g, '');
			let text = '';

			const clientName = bill.customer_name;
			const billNo = bill.bill_no.split('-').pop();
			const due = bill.due_amount;

			if (templateType === 'booking') {
				text = `Hello ${clientName},\n\nYour tailoring order #${billNo} has been successfully booked at ThreadCraft ERP.\n\n📅 Trial Date: ${bill_date_format(bill.trial_date)}\n📅 Delivery Date: ${bill_date_format(bill.delivery_date)}\n💵 Total Amt: ₹${bill.grand_total}\n💵 Paid: ₹${bill.paid_amount}\n🔴 Balance Due: ₹${due}\n\nThank you for choosing us! 🧵`;
			} else if (templateType === 'ready_pickup') {
				text = `Hello ${clientName},\n\nGreat news! Your garments under order #${billNo} are stitched, pressed, quality-checked, and ready for pickup. 🎉\n\n🔴 Outstanding Due: ₹${due}\n\nPlease visit the shop at your earliest convenience. Thank you! 🧵`;
			} else if (templateType === 'due_reminder') {
				text = `Hello ${clientName},\n\nThis is a friendly reminder regarding your pending tailoring delivery order #${billNo}.\n\n📅 Delivery Date: ${bill_date_format(bill.delivery_date)}\n🔴 Outstanding Due: ₹${due}\n\nPlease keep the amount ready for pickup. Thank you!`;
			}

			// Format number with Indian country code (+91) if 10 digits
			const formattedMobile = mobile.length === 10 ? `91${mobile}` : mobile;
			const waUrl = `https://wa.me/${formattedMobile}?text=${encodeURIComponent(text)}`;
			
			// Open WhatsApp in a new tab
			window.open(waUrl, '_blank');
		}

		function bill_date_format(dateStr) {
			if (!dateStr) return '';
			const parts = dateStr.split('-');
			if (parts.length === 3) {
				return `${parts[2]}-${parts[1]}-${parts[0]}`;
			}
			return dateStr;
		}


		// 11. PRINTING DOCUMENTS MODAL
		const printModal = $c('#print-modal');
		const printModalClose = $c('#print-modal-close');
		const printBody = $c('#print-body');

		if (printModalClose) {
			printModalClose.addEventListener('click', () => printModal.classList.remove('active'));
		}

		function openPrintSlip(type, data) {
			printModal.classList.add('active');
			let html = '';

			if (type === 'measurement') {
				// Styling checks summary in Hindi/English
				const activeStyles = [];
				for (const prop in data) {
					if (data[prop] === true && prop !== 'customer_name' && prop !== 'mobile_no') {
						activeStyles.push(prop.replace(/_/g, ' ').toUpperCase());
					}
				}

				html = `
					<div class="tf-print-slip">
						<div class="text-center" style="border-bottom: 2px solid #000; padding-bottom:10px; margin-bottom:15px;">
							<h2>THREADCRAFT ERP - MEASUREMENT SHEET</h2>
							<p>Customer Profile Specifications Record</p>
						</div>
						<table class="tf-table" style="border:1px solid #000; margin-bottom:15px;">
							<tr>
								<td><strong>Customer Name:</strong></td>
								<td>${data.customer_name}</td>
								<td><strong>Mobile No:</strong></td>
								<td>${data.mobile_no}</td>
							</tr>
							<tr>
								<td><strong>Height (cm):</strong></td>
								<td>${data.height || '-'}</td>
								<td><strong>Weight (kg):</strong></td>
								<td>${data.weight || '-'}</td>
							</tr>
							<tr>
								<td><strong>Date Recorded:</strong></td>
								<td colspan="3">${new Date().toLocaleDateString('en-IN')}</td>
							</tr>
						</table>

						<h3>👕 SHIRT DIMENSIONS (TOP)</h3>
						<table class="tf-table" style="border:1px solid #000; text-align:center; margin-bottom:15px;">
							<thead>
								<tr style="background:#eee">
									<th>Length</th>
									<th>Chest</th>
									<th>Front</th>
									<th>Shoulder</th>
									<th>Sleeve</th>
									<th>Collar</th>
									<th>Cuff</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td><strong>${data.shirt_length || '-'}</strong></td>
									<td><strong>${data.shirt_chest || '-'}</strong></td>
									<td><strong>${data.shirt_front || '-'}</strong></td>
									<td><strong>${data.shirt_shoulder || '-'}</strong></td>
									<td><strong>${data.shirt_sleeve || '-'}</strong></td>
									<td><strong>${data.shirt_collar || '-'}</strong></td>
									<td><strong>${data.shirt_cuff || '-'}</strong></td>
								</tr>
							</tbody>
						</table>

						<h3>👖 PANT DIMENSIONS (BOTTOM)</h3>
						<table class="tf-table" style="border:1px solid #000; text-align:center; margin-bottom:15px;">
							<thead>
								<tr style="background:#eee">
									<th>Length</th>
									<th>Waist (Kamar)</th>
									<th>Seat/Thigh (Jola)</th>
									<th>Knee (Ghtan)</th>
								</tr>
							</thead>
							<tbody>
								<tr>
									<td><strong>${data.pant_length || '-'}</strong></td>
									<td><strong>${data.pant_kamar || '-'}</strong></td>
									<td><strong>${data.pant_jola || '-'}</strong></td>
									<td><strong>${data.pant_ghtan || '-'}</strong></td>
								</tr>
							</tbody>
						</table>

						<h3>📦 STYLING CHECKS SUMMARY</h3>
						<div style="border:1px solid #000; padding:10px; font-size:0.9rem; line-height:1.5;">
							${activeStyles.length > 0 ? activeStyles.join(', ') : 'No special designs specified.'}
						</div>
					</div>
				`;
			} else if (type === 'invoice') {
				const rowsHTML = data.items.map((item, idx) => `
					<tr>
						<td>${idx + 1}</td>
						<td>${item.item_name}</td>
						<td>${item.pcs}</td>
						<td>₹${item.rate}</td>
						<td>₹${item.amount}</td>
					</tr>
				`).join('');

				html = `
					<div class="tf-print-slip" style="font-family: monospace;">
						<div class="text-center" style="border-bottom:1px dashed #000; padding-bottom:10px; margin-bottom:15px;">
							<h2>THREADCRAFT TAILORS</h2>
							<p>123 Fabric Lane, Custom Market</p>
							<p>Phone: +91 9900990099</p>
							<h3>INVOICE</h3>
						</div>
						<div style="margin-bottom:15px; font-size:0.95rem">
							<strong>Bill No:</strong> ${data.bill_no}<br>
							<strong>Date:</strong> ${bill_date_format(data.bill_date)}<br>
							<strong>Customer:</strong> ${data.customer_name} (${data.mobile_no})<br>
							<strong>Trial Date:</strong> ${bill_date_format(data.trial_date)} | <strong>Delivery:</strong> ${bill_date_format(data.delivery_date)}
						</div>
						
						<table class="tf-table" style="margin-bottom:15px; font-size:0.95rem">
							<thead>
								<tr style="border-bottom:1px dashed #000">
									<th>Sr</th>
									<th>Particulars</th>
									<th>Qty</th>
									<th>Rate</th>
									<th>Amount</th>
								</tr>
							</thead>
							<tbody>
								${rowsHTML}
							</tbody>
						</table>

						<div style="border-top:1px dashed #000; padding-top:10px; text-align:right; font-size:1rem; line-height:1.4;">
							Extra Charges: ₹${data.extra}<br>
							Fabric charges: ₹${data.fabric_amt}<br>
							<strong>Grand Total: ₹${data.grand_total}</strong><br>
							Discount (Kasar): ₹${data.kasar}<br>
							Advance Paid: ₹${data.paid_amount}<br>
							<strong style="font-size:1.1rem; color:red">Outstanding Due: ₹${data.due_amount}</strong>
						</div>

						<div class="text-center" style="margin-top:30px; border-top:1px dashed #000; padding-top:10px;">
							<p>Thank you for your business! Please bring this slip on trial and delivery dates.</p>
						</div>
					</div>
				`;
			} else if (type === 'fabric') {
				const rowsHTML = data.sales_items.map((item, idx) => `
					<tr>
						<td>${idx + 1}</td>
						<td>${item.taka_number}</td>
						<td>${item.particulars || '-'}</td>
						<td>${item.qty_meters}m</td>
						<td>₹${item.rate}</td>
						<td>₹${item.amount}</td>
					</tr>
				`).join('');

				html = `
					<div class="tf-print-slip" style="font-family: monospace;">
						<div class="text-center" style="border-bottom:1px dashed #000; padding-bottom:10px; margin-bottom:15px;">
							<h2>THREADCRAFT TEXTILES</h2>
							<p>Retail Fabric Bolt Sales</p>
							<h3>FABRIC INVOICE</h3>
						</div>
						<div style="margin-bottom:15px; font-size:0.95rem">
							<strong>Invoice No:</strong> ${data.bill_no}<br>
							<strong>Ref Inv No:</strong> ${data.inv_no || '-'}<br>
							<strong>Date:</strong> ${bill_date_format(data.bill_date)}<br>
							<strong>Client:</strong> ${data.customer_name} (${data.mobile_no})
						</div>
						
						<table class="tf-table" style="margin-bottom:15px; font-size:0.95rem">
							<thead>
								<tr style="border-bottom:1px dashed #000">
									<th>Sr</th>
									<th>Taka No</th>
									<th>Brand/Brand</th>
									<th>Meters</th>
									<th>Rate/m</th>
									<th>Amount</th>
								</tr>
							</thead>
							<tbody>
								${rowsHTML}
							</tbody>
						</table>

						<div style="border-top:1px dashed #000; padding-top:10px; text-align:right; font-size:1.05rem;">
							Total Meters Sold: ${data.total_mtrs}m<br>
							Subtotal: ₹${data.total_amt}<br>
							Discount (${data.dis_pct}%): ₹${data.discount.toFixed(2)}<br>
							<strong>Net Amount: ₹${data.net_amt.toFixed(2)}</strong><br>
							Paid: ₹${data.paid_amount}<br>
							<strong>Total Due: ₹${data.due_amount.toFixed(2)}</strong>
						</div>
					</div>
				`;
			} else if (type === 'cutting_instruction') {
				const b = data.bill;
				const m = data.measurement;
				const activeStyles = [];
				for (const prop in m) {
					if (m[prop] === true && prop !== 'customer_name' && prop !== 'mobile_no') {
						activeStyles.push(prop.replace(/_/g, ' ').toUpperCase());
					}
				}

				html = `
					<div class="tf-print-slip" style="border: 2px solid #000; padding:15px;">
						<div class="text-center" style="border-bottom: 2px solid #000; padding-bottom:5px; margin-bottom:10px;">
							<h2>WORKSHOP CUTTING SLIP</h2>
							<h3>ORDER #${b.bill_no.split('-').pop()}</h3>
						</div>
						<div style="display:flex; justify-content:space-between; margin-bottom:10px;">
							<div><strong>Client:</strong> ${b.customer_name}</div>
							<div><strong>Mobile:</strong> ${b.mobile_no}</div>
							<div><strong>Deliver By:</strong> ${b.delivery_date}</div>
						</div>

						<table class="tf-table" style="border:1px solid #000; margin-bottom:10px; text-align:center;">
							<tr style="background:#eee">
								<th colspan="7">👕 SHIRT MEASUREMENTS</th>
							</tr>
							<tr>
								<td>L: <strong>${m.shirt_length || '-'}</strong></td>
								<td>C: <strong>${m.shirt_chest || '-'}</strong></td>
								<td>F: <strong>${m.shirt_front || '-'}</strong></td>
								<td>S: <strong>${m.shirt_shoulder || '-'}</strong></td>
								<td>Sl: <strong>${m.shirt_sleeve || '-'}</strong></td>
								<td>Collar: <strong>${m.shirt_collar || '-'}</strong></td>
								<td>Cuff: <strong>${m.shirt_cuff || '-'}</strong></td>
							</tr>
						</table>

						<table class="tf-table" style="border:1px solid #000; margin-bottom:10px; text-align:center;">
							<tr style="background:#eee">
								<th colspan="4">👖 PANT MEASUREMENTS</th>
							</tr>
							<tr>
								<td>L: <strong>${m.pant_length || '-'}</strong></td>
								<td>W: <strong>${m.pant_kamar || '-'}</strong></td>
								<td>J: <strong>${m.pant_jola || '-'}</strong></td>
								<td>K: <strong>${m.pant_ghtan || '-'}</strong></td>
							</tr>
						</table>

						<div>
							<strong>Styling Checklist Details:</strong>
							<p style="font-size:0.9rem; margin-top:5px; padding:6px; border:1px dashed #555;">
								${activeStyles.length > 0 ? activeStyles.join(', ') : 'Standard Stitching.'}
							</p>
						</div>
						
						<div style="margin-top:15px; font-size:0.85rem">
							<strong>Remarks / Note:</strong> ${b.remark || 'None'}
						</div>
					</div>
				`;
			}

			printBody.innerHTML = html;
		}


		// 12. UTILITY METRICS AND INITIALIZERS
		function updateMetrics() {
			const bills = JSON.parse(localStorage.getItem('tf_bills') || '[]');
			
			const activeCount = bills.filter(b => b.status !== 'Delivered').length;
			const stitchingCount = bills.filter(b => b.status === 'Stitching').length;
			const readyCount = bills.filter(b => b.status === 'Ready').length;
			
			// Total billing today
			let billingToday = 0;
			const todayStr = new Date().toISOString().split('T')[0];
			bills.forEach(b => {
				if (b.bill_date === todayStr) {
					billingToday += b.grand_total;
				}
			});

			if ($c('#metric-active-count')) $c('#metric-active-count').innerText = activeCount;
			if ($c('#metric-stitching-count')) $c('#metric-stitching-count').innerText = stitchingCount;
			if ($c('#metric-ready-count')) $c('#metric-ready-count').innerText = readyCount;
			if ($c('#metric-today-billing')) $c('#metric-today-billing').innerText = `₹${billingToday}`;
		}

		// Set today's date in selectors on load
		const today = new Date().toISOString().split('T')[0];
		if ($c('#b-trial-date')) $c('#b-trial-date').value = today;
		if ($c('#b-delivery-date')) $c('#b-delivery-date').value = today;
		if ($c('#f-date')) $c('#f-date').value = today;

		// Add default rows to tables on start
		addBillingRow('SHIRT', 1, 400);
		addBillingRow('PANT', 1, 500);
		addFabricRow();

		// Initial render calls
		updateMetrics();
	}
})();
