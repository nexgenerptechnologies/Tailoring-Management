// Copyright (c) 2026, NexGen ERP Technologies and contributors
// For license information, please see license.txt

frappe.ui.form.on('Tailoring Bill', {
	refresh: function(frm) {
		// Calculate on refresh
		frm.trigger('calculate_totals');
	},
	extra: function(frm) {
		frm.trigger('calculate_totals');
	},
	fabric_amt: function(frm) {
		frm.trigger('calculate_totals');
	},
	kasar: function(frm) {
		frm.trigger('calculate_totals');
	},
	paid_amount: function(frm) {
		frm.trigger('calculate_totals');
	},
	calculate_totals: function(frm) {
		let item_total = 0;
		if (frm.doc.items) {
			frm.doc.items.forEach(item => {
				let amt = (item.pcs || 0) * (item.rate || 0);
				if (item.amount !== amt) {
					frappe.model.set_value(item.doctype, item.name, 'amount', amt);
				}
				item_total += amt;
			});
		}
		let grand_total = item_total + (frm.doc.extra || 0) + (frm.doc.fabric_amt || 0);
		let due_amount = grand_total - (frm.doc.kasar || 0) - (frm.doc.paid_amount || 0);

		frm.set_value('grand_total', grand_total);
		frm.set_value('due_amount', due_amount);
	}
});

frappe.ui.form.on('Tailoring Bill Item', {
	pcs: function(frm, cdn, cdt) {
		let row = frappe.get_doc(cdt, cdn);
		frappe.model.set_value(cdt, cdn, 'amount', (row.pcs || 0) * (row.rate || 0));
		frm.trigger('calculate_totals');
	},
	rate: function(frm, cdn, cdt) {
		let row = frappe.get_doc(cdt, cdn);
		frappe.model.set_value(cdt, cdn, 'amount', (row.pcs || 0) * (row.rate || 0));
		frm.trigger('calculate_totals');
	},
	items_remove: function(frm) {
		frm.trigger('calculate_totals');
	}
});
