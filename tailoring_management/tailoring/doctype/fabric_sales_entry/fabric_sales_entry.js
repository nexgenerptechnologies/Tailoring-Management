// Copyright (c) 2026, NexGen ERP Technologies and contributors
// For license information, please see license.txt

frappe.ui.form.on('Fabric Sales Entry', {
	refresh: function(frm) {
		frm.trigger('calculate_totals');
	},
	dis_pct: function(frm) {
		if (frm.doc.total_amt) {
			let disc = (frm.doc.total_amt || 0.0) * ((frm.doc.dis_pct || 0.0) / 100.0);
			frm.set_value('discount', disc);
		}
		frm.trigger('calculate_totals');
	},
	discount: function(frm) {
		frm.trigger('calculate_totals');
	},
	paid_amount: function(frm) {
		frm.trigger('calculate_totals');
	},
	calculate_totals: function(frm) {
		let total_mtrs = 0.0;
		let total_amt = 0.0;
		if (frm.doc.sales_items) {
			frm.doc.sales_items.forEach(item => {
				let amt = (item.qty_meters || 0.0) * (item.rate || 0.0);
				if (item.amount !== amt) {
					frappe.model.set_value(item.doctype, item.name, 'amount', amt);
				}
				total_mtrs += (item.qty_meters || 0.0);
				total_amt += amt;
			});
		}
		let net_amt = total_amt - (frm.doc.discount || 0.0);
		let total_due = net_amt - (frm.doc.paid_amount || 0.0);

		frm.set_value('total_mtrs', total_mtrs);
		frm.set_value('total_amt', total_amt);
		frm.set_value('net_amt', net_amt);
		frm.set_value('total_due', total_due);
	}
});

frappe.ui.form.on('Fabric Sales Item', {
	qty_meters: function(frm, cdn, cdt) {
		let row = frappe.get_doc(cdt, cdn);
		frappe.model.set_value(cdt, cdn, 'amount', (row.qty_meters || 0.0) * (row.rate || 0.0));
		frm.trigger('calculate_totals');
	},
	rate: function(frm, cdn, cdt) {
		let row = frappe.get_doc(cdt, cdn);
		frappe.model.set_value(cdt, cdn, 'amount', (row.qty_meters || 0.0) * (row.rate || 0.0));
		frm.trigger('calculate_totals');
	},
	sales_items_remove: function(frm) {
		frm.trigger('calculate_totals');
	}
});
