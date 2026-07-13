# -*- coding: utf-8 -*-
# Copyright (c) 2026, NexGen ERP Technologies and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document

class FabricSalesEntry(Document):
	def validate(self):
		self.calculate_totals()

	def calculate_totals(self):
		total_mtrs = 0
		total_amt = 0
		if self.sales_items:
			for item in self.sales_items:
				item.amount = (item.qty_meters or 0.0) * (item.rate or 0.0)
				total_mtrs += item.qty_meters or 0.0
				total_amt += item.amount

		self.total_mtrs = total_mtrs
		self.total_amt = total_amt

		# Calculate discount from discount percentage if changed
		if self.dis_pct:
			self.discount = total_amt * (self.dis_pct / 100.0)

		self.net_amt = total_amt - (self.discount or 0.0)
		self.total_due = self.net_amt - (self.paid_amount or 0.0)
